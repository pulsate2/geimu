import type { GameGlobals, GameState, MilestoneId } from './types';
import { DEFAULT_GLOBALS } from './format';
import {
	computeCashflow,
	computeDebtCeiling,
	computeInterest,
	computeInterestRate,
	isLiquidating
} from './formulas';
import { MILESTONES } from './content';

function checkMilestones(state: GameState): void {
	for (const m of MILESTONES) {
		if (!state.milestones[m.id] && state.debt >= m.debtThreshold) {
			state.milestones[m.id as MilestoneId] = true;
		}
	}
}

function pruneBuffs(state: GameState, now: number): void {
	state.buffs = state.buffs.filter((b) => b.endsAt > now);
}

/**
 * Advance the simulation by `dtMs` milliseconds (may be large for offline).
 * Mutates `state` in place. Returns whether a bailout fired.
 */
export function advance(
	state: GameState,
	dtMs: number,
	g: GameGlobals = DEFAULT_GLOBALS
): { bailout: boolean } {
	if (dtMs <= 0) {
		state.lastTickAt += Math.max(0, dtMs);
		return { bailout: false };
	}

	// Cap offline
	const capped = Math.min(dtMs, g.offlineCapMs);
	const slice = g.tickMs;
	let remaining = capped;
	let bailout = false;
	let now = state.lastTickAt;

	while (remaining > 0) {
		const step = Math.min(slice, remaining);
		const dt = step / 1000;
		now += step;
		state.lastTickAt = now;
		pruneBuffs(state, now);

		const cashflow = computeCashflow(state);
		const interest = computeInterest(state, g);
		const net = cashflow - interest;

		state.cash += net * dt;

		// Auto-roll: cover negative cash by taking on more debt
		if (state.autoRoll && state.cash < 0) {
			const need = -state.cash;
			const ceil = computeDebtCeiling(state, g);
			const room = Math.max(0, ceil - state.debt);
			const borrow = Math.min(need, room);
			state.debt += borrow;
			state.cash += borrow;
			// if still negative and no room → potential liquidation
		}

		// Interest also grows debt slightly when auto-rolling interest as new debt is optional;
		// design: interest is paid from cash (or rolled into debt via autoRoll above).

		if (state.debt > state.lifetimeMaxDebt) {
			state.lifetimeMaxDebt = state.debt;
		}

		checkMilestones(state);

		// Bailout: too_big_to_fail once per run when liquidating
		if (
			!bailout &&
			!state.bailoutUsed &&
			state.milestones.too_big_to_fail &&
			isLiquidating(state, g)
		) {
			// inject ~3 minutes of current cashflow as cash + 20% ceiling room as debt relief
			const cf = Math.max(computeCashflow(state), 1);
			state.cash += cf * 180;
			state.debt = Math.min(state.debt, computeDebtCeiling(state, g) * 0.85);
			state.bailoutUsed = true;
			bailout = true;
		}

		remaining -= step;

		// Soft stop if fully liquidated with no auto path — keep ticking so UI can prompt prestige
		void computeInterestRate; // keep import used for tree-shaking safety
	}

	// If dt was capped, still jump lastTickAt to real now caller will set
	return { bailout };
}

/** Catch up from lastTickAt to `now`. */
export function catchUp(state: GameState, now: number, g: GameGlobals = DEFAULT_GLOBALS) {
	const dt = now - state.lastTickAt;
	if (dt <= 0) {
		state.lastTickAt = now;
		return { bailout: false, offlineMs: 0 };
	}
	const result = advance(state, dt, g);
	state.lastTickAt = now;
	return { ...result, offlineMs: Math.min(dt, g.offlineCapMs) };
}
