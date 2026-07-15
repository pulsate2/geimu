import { writable, get, type Readable } from 'svelte/store';
import type { BuyableId, GameState, SkillId, UpgradeId } from './types';
import { freshState, cloneState, hydrateState } from './state';
import { DEFAULT_GLOBALS } from './format';
import {
	buyableCost,
	canPrestige,
	computeCashflow,
	computeDebtCeiling,
	computeInterest,
	computeNetCashflow,
	creditRatio,
	isBuyableUnlocked,
	prestigeGain,
	upgradeLevel
} from './formulas';
import { getBuyable, getSkill, getUpgrade } from './content';
import { catchUp } from './tick';

/** Internal mutable store — UI should use controller, not this. */
export const _state = writable<GameState>(freshState());

export type GameStore = Readable<GameState>;
export const gameState: GameStore = {
	subscribe: _state.subscribe
};

function mutate(fn: (s: GameState) => void): void {
	_state.update((s) => {
		const next = cloneState(s);
		fn(next);
		return next;
	});
}

export function replaceState(s: GameState): void {
	_state.set(cloneState(s));
}

export function getSnapshot(): GameState {
	return cloneState(get(_state));
}

/** Borrow more debt up to ceiling (manual "加杠杆") */
export function borrow(amount: number): boolean {
	let ok = false;
	mutate((s) => {
		if (amount <= 0) return;
		const ceil = computeDebtCeiling(s);
		const room = Math.max(0, ceil - s.debt);
		const take = Math.min(amount, room);
		if (take <= 0) return;
		s.debt += take;
		s.cash += take;
		if (s.debt > s.lifetimeMaxDebt) s.lifetimeMaxDebt = s.debt;
		ok = true;
	});
	return ok;
}

/** Pay down debt with cash */
export function repay(amount: number): boolean {
	let ok = false;
	mutate((s) => {
		if (amount <= 0 || s.cash <= 0 || s.debt <= 0) return;
		const pay = Math.min(amount, s.cash, s.debt);
		s.cash -= pay;
		s.debt -= pay;
		ok = pay > 0;
	});
	return ok;
}

export function buyBuyable(id: BuyableId): boolean {
	let ok = false;
	mutate((s) => {
		if (!isBuyableUnlocked(s, id)) return;
		const def = getBuyable(id);
		if (!def) return;
		const lvl = s.buyables[id] ?? 0;
		const cost = buyableCost(def, lvl);
		// Cost is paid as NEW DEBT (and you get the asset). Need cash buffer optional —
		// design: purchasing increases debt by cost (borrowing to buy).
		const ceil = computeDebtCeiling(s);
		// After purchase ceiling rises, so allow if debt+cost is roughly within new ceiling
		const newCeil = ceil + def.ceilingPerLevel; // approximate +1 level ceiling
		if (s.debt + cost > newCeil * 1.05 && s.debt + cost > ceil) {
			// still allow if player has cash to cover overshoot
			if (s.cash < cost * 0.1) return;
		}
		s.debt += cost;
		s.buyables[id] = lvl + 1;
		if (s.debt > s.lifetimeMaxDebt) s.lifetimeMaxDebt = s.debt;
		ok = true;
	});
	return ok;
}

export function useSkill(id: SkillId): boolean {
	let ok = false;
	mutate((s) => {
		const def = getSkill(id);
		if (!def) return;
		const now = Date.now();
		const last = s.skillCooldowns[id] ?? 0;
		if (now - last < def.cooldown * 1000) return;

		// karma with audit exemption reduction at generation time
		const exemption = upgradeLevel(s, 'audit_exemption');
		const karmaGain = def.karmaCost * Math.pow(0.5, exemption);
		s.auditKarma += karmaGain;
		s.skillCooldowns[id] = now;

		if (id === 'creative_accounting') {
			s.buffs.push({ skillId: id, endsAt: now + def.duration * 1000 });
		} else if (id === 'synthetic_cdo') {
			s.debt *= 0.9;
			// +0.5% per minute ≈ 0.0000833 /s
			s.cdoRatePenalty += 0.0000833;
		} else if (id === 'layoff_ritual') {
			const net = computeNetCashflow(s);
			// 5 minutes of net (if negative, still grant |gross| * 0.5 floor)
			const grant = Math.max(net * 300, computeCashflow(s) * 60);
			s.cash += Math.max(0, grant);
			s.outputMult *= 0.85;
		}
		ok = true;
	});
	return ok;
}

export function setLeverage(mode: 0 | 1): void {
	mutate((s) => {
		if (!s.milestones.series_a) return;
		s.leverage = mode;
	});
}

export function toggleAutoRoll(): void {
	mutate((s) => {
		s.autoRoll = !s.autoRoll;
	});
}

export function prestige(): { ok: boolean; gained: number } {
	let gained = 0;
	let ok = false;
	mutate((s) => {
		if (!canPrestige(s)) return;
		gained = prestigeGain(s);
		if (gained <= 0) return;

		const keepUpgrades = { ...s.upgrades };
		const pc = s.politicalCapital + gained;
		const count = s.prestigeCount + 1;
		const lifeMax = Math.max(s.lifetimeMaxDebt, s.debt);
		const pMult = s.prestigeMult;

		// Reset run, keep meta
		const next = freshState(Date.now());
		next.politicalCapital = pc;
		next.prestigeCount = count;
		next.lifetimeMaxDebt = lifeMax;
		next.upgrades = keepUpgrades;
		next.prestigeMult = pMult;
		// revolving door etc. already in upgrades; base ceiling derived at runtime

		Object.assign(s, next);
		ok = true;
	});
	return { ok, gained };
}

export function buyLayer1Upgrade(id: UpgradeId): boolean {
	let ok = false;
	mutate((s) => {
		const def = getUpgrade(id);
		if (!def) return;
		const lvl = s.upgrades[id] ?? 0;
		if (lvl >= def.maxLevel) return;
		// cost scales lightly: cost * (lvl+1)
		const cost = def.cost * (lvl + 1);
		if (s.politicalCapital < cost) return;
		s.politicalCapital -= cost;
		s.upgrades[id] = lvl + 1;
		// small prestige mult bump for engagement
		s.prestigeMult *= 1.05;
		ok = true;
	});
	return ok;
}

export function tickOnce(now = Date.now()): { bailout: boolean; offlineMs: number } {
	let result = { bailout: false, offlineMs: 0 };
	mutate((s) => {
		result = catchUp(s, now, DEFAULT_GLOBALS);
	});
	return result;
}

export function loadFromPayload(payload: unknown, now = Date.now()): void {
	const hydrated = hydrateState(payload, now);
	// catch up offline after load
	catchUp(hydrated, now, DEFAULT_GLOBALS);
	_state.set(hydrated);
}

/** Full wipe — new game. Keeps nothing (unlike prestige). */
export function hardReset(now = Date.now()): void {
	_state.set(freshState(now));
}

export function exportPayload(): GameState {
	return getSnapshot();
}

// re-export helpers for UI
export {
	computeCashflow,
	computeDebtCeiling,
	computeInterest,
	computeNetCashflow,
	creditRatio,
	buyableCost,
	prestigeGain,
	canPrestige,
	isBuyableUnlocked
};
