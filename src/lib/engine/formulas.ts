import type {
	BuyableDef,
	BuyableId,
	GameGlobals,
	GameState,
	UpgradeId
} from './types';
import { DEFAULT_GLOBALS, clamp } from './format';
import { BUYABLES, getBuyable } from './content';

/** Cost to buy next level of a buyable (current level → level+1) */
export function buyableCost(def: BuyableDef, level: number): number {
	return def.baseCost * Math.pow(def.costGrowth, level);
}

/** Cashflow output per second from a buyable at given level */
export function buyableOutput(def: BuyableDef, level: number, outputMult: number): number {
	if (level <= 0) return 0;
	return def.baseOutput * Math.pow(level, def.outputExp) * outputMult;
}

/** Ceiling contribution from one buyable */
export function buyableCeiling(def: BuyableDef, level: number): number {
	return def.ceilingPerLevel * level;
}

export function upgradeLevel(state: GameState, id: UpgradeId): number {
	return state.upgrades[id] ?? 0;
}

/** Effective base debt ceiling including revolving door */
export function baseCeiling(state: GameState, g: GameGlobals = DEFAULT_GLOBALS): number {
	const door = upgradeLevel(state, 'revolving_door');
	// +1000% per level → ×(1 + 10 * level)
	const mult = 1 + 10 * door;
	return g.baseDebtCeiling * mult;
}

/** Total debt ceiling from assets + base + leverage dial */
export function computeDebtCeiling(state: GameState, g: GameGlobals = DEFAULT_GLOBALS): number {
	let ceil = baseCeiling(state, g);
	for (const def of BUYABLES) {
		if (def.requiresUpgrade && upgradeLevel(state, def.requiresUpgrade) < 1) continue;
		const lvl = state.buyables[def.id] ?? 0;
		ceil += buyableCeiling(def, lvl);
	}
	// leverage: short= tighter (×0.85), long = wider (×1.35)
	const levMult = state.leverage === 1 ? 1.35 : state.milestones.series_a ? 0.85 : 1;
	return ceil * levMult;
}

/** Gross cashflow from all assets (/s) */
export function computeCashflow(state: GameState): number {
	let sum = 0;
	for (const def of BUYABLES) {
		if (def.requiresUpgrade && upgradeLevel(state, def.requiresUpgrade) < 1) continue;
		const lvl = state.buyables[def.id] ?? 0;
		sum += buyableOutput(def, lvl, state.outputMult);
	}
	return sum;
}

/**
 * Effective interest rate per second.
 * Calm below danger ratio; exponential blow-up past it.
 * rate_cut upgrade shrinks beta.
 */
export function computeInterestRate(state: GameState, g: GameGlobals = DEFAULT_GLOBALS): number {
	const ceil = computeDebtCeiling(state, g);
	const ratio = ceil > 0 ? state.debt / ceil : 999;
	const doorBetaCut = upgradeLevel(state, 'rate_cut');
	// each level reduces beta by 15%
	const beta = g.creditBeta * Math.pow(0.85, doorBetaCut);

	let mult = 1;
	if (ratio > g.creditDangerRatio) {
		const over = (ratio - g.creditDangerRatio) / Math.max(1e-9, 1 - g.creditDangerRatio);
		mult = Math.pow(1 + over, beta);
	}

	// creative accounting buff forces minimum rate
	const now = state.lastTickAt;
	const shield = state.buffs.find((b) => b.skillId === 'creative_accounting' && b.endsAt > now);
	if (shield) {
		mult = 1; // force base only
	}

	// leverage dial interest: long-term higher
	const levMult = state.leverage === 1 ? 1.6 : state.milestones.series_a ? 0.75 : 1;

	return (g.baseInterestRate + state.cdoRatePenalty) * mult * levMult;
}

export function computeInterest(state: GameState, g: GameGlobals = DEFAULT_GLOBALS): number {
	return state.debt * computeInterestRate(state, g);
}

export function computeNetCashflow(state: GameState, g: GameGlobals = DEFAULT_GLOBALS): number {
	return computeCashflow(state) - computeInterest(state, g);
}

export function creditRatio(state: GameState, g: GameGlobals = DEFAULT_GLOBALS): number {
	const ceil = computeDebtCeiling(state, g);
	return ceil > 0 ? state.debt / ceil : 0;
}

/** Karma penalty K in [0, maxKarmaPenalty] */
export function karmaPenalty(state: GameState, g: GameGlobals = DEFAULT_GLOBALS): number {
	const exemption = upgradeLevel(state, 'audit_exemption');
	// 50% less karma generation effectively handled at skill use; here scale remaining
	const effectiveKarma = state.auditKarma * Math.pow(0.5, exemption);
	return clamp(effectiveKarma / g.karmaScale, 0, g.maxKarmaPenalty);
}

/**
 * Prestige political capital gain:
 * P = floor( (log10(D / D_base))^α * (1 - K) * M )
 */
export function prestigeGain(state: GameState, g: GameGlobals = DEFAULT_GLOBALS): number {
	if (state.debt < g.prestigeDebtBase) return 0;
	const logPart = Math.log10(state.debt / g.prestigeDebtBase);
	const K = karmaPenalty(state, g);
	const raw = Math.pow(logPart, g.prestigeAlpha) * (1 - K) * state.prestigeMult;
	return Math.max(0, Math.floor(raw));
}

export function canPrestige(state: GameState, g: GameGlobals = DEFAULT_GLOBALS): boolean {
	return state.debt >= g.prestigeDebtBase && prestigeGain(state, g) > 0;
}

/** Liquidation: debt > ceiling AND cash < 0 AND cannot borrow more */
export function isLiquidating(state: GameState, g: GameGlobals = DEFAULT_GLOBALS): boolean {
	const ceil = computeDebtCeiling(state, g);
	return state.debt >= ceil && state.cash < 0;
}

export function isBuyableUnlocked(state: GameState, id: BuyableId): boolean {
	const def = getBuyable(id);
	if (!def) return false;
	if (def.requiresUpgrade) return upgradeLevel(state, def.requiresUpgrade) >= 1;
	return true;
}
