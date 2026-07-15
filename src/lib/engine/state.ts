import type { GameState } from './types';
import { DEFAULT_GLOBALS } from './format';

export function freshState(now = Date.now()): GameState {
	return {
		version: 1,
		lastTickAt: now,
		cash: DEFAULT_GLOBALS.startCash,
		debt: 0,
		auditKarma: 0,
		politicalCapital: 0,
		prestigeCount: 0,
		lifetimeMaxDebt: 0,
		buyables: {},
		skillCooldowns: {},
		milestones: {},
		upgrades: {},
		buffs: [],
		autoRoll: true,
		leverage: 0,
		bailoutUsed: false,
		cdoRatePenalty: 0,
		outputMult: 1,
		prestigeMult: 1
	};
}

export function cloneState(s: GameState): GameState {
	return {
		...s,
		buyables: { ...s.buyables },
		skillCooldowns: { ...s.skillCooldowns },
		milestones: { ...s.milestones },
		upgrades: { ...s.upgrades },
		buffs: s.buffs.map((b) => ({ ...b }))
	};
}

/** Merge saved payload safely; drop unknown fields / fix missing ones */
export function hydrateState(raw: unknown, now = Date.now()): GameState {
	const base = freshState(now);
	if (!raw || typeof raw !== 'object') return base;
	const r = raw as Partial<GameState>;
	return {
		...base,
		...r,
		version: 1,
		buyables: { ...(r.buyables ?? {}) },
		skillCooldowns: { ...(r.skillCooldowns ?? {}) },
		milestones: { ...(r.milestones ?? {}) },
		upgrades: { ...(r.upgrades ?? {}) },
		buffs: Array.isArray(r.buffs) ? r.buffs.map((b) => ({ ...b })) : [],
		// never trust lastTickAt into the future
		lastTickAt: typeof r.lastTickAt === 'number' ? Math.min(r.lastTickAt, now) : now
	};
}
