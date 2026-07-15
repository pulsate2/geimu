import { describe, it, expect } from 'vitest';
import {
	buyableCost,
	buyableOutput,
	computeCashflow,
	computeDebtCeiling,
	computeInterestRate,
	prestigeGain,
	karmaPenalty,
	canPrestige
} from '../formulas';
import { freshState } from '../state';
import { DEFAULT_GLOBALS } from '../format';
import { BUYABLES } from '../content';
import { advance, catchUp } from '../tick';

describe('buyable formulas', () => {
	const def = BUYABLES[0]; // ppt_factory

	it('cost grows exponentially 1.5^n', () => {
		expect(buyableCost(def, 0)).toBe(100);
		expect(buyableCost(def, 1)).toBeCloseTo(150);
		expect(buyableCost(def, 2)).toBeCloseTo(225);
	});

	it('output scales with level^exp', () => {
		expect(buyableOutput(def, 0, 1)).toBe(0);
		expect(buyableOutput(def, 1, 1)).toBeCloseTo(2);
		expect(buyableOutput(def, 4, 1)).toBeCloseTo(2 * Math.pow(4, 1.5));
		expect(buyableOutput(def, 4, 0.85)).toBeCloseTo(2 * Math.pow(4, 1.5) * 0.85);
	});
});

describe('debt ceiling & cashflow', () => {
	it('base ceiling with revolving door ×11 per level', () => {
		const s = freshState();
		expect(computeDebtCeiling(s)).toBe(DEFAULT_GLOBALS.baseDebtCeiling);
		s.upgrades.revolving_door = 1;
		expect(computeDebtCeiling(s)).toBe(DEFAULT_GLOBALS.baseDebtCeiling * 11);
	});

	it('assets add ceiling and cashflow', () => {
		const s = freshState();
		s.buyables.ppt_factory = 2;
		s.buyables.tier3_land = 1;
		const cf = computeCashflow(s);
		expect(cf).toBeGreaterThan(0);
		expect(computeDebtCeiling(s)).toBeGreaterThan(DEFAULT_GLOBALS.baseDebtCeiling);
	});

	it('space mining locked without media_control', () => {
		const s = freshState();
		s.buyables.space_mining = 5;
		// without upgrade, ignored
		expect(computeCashflow(s)).toBe(0);
		s.upgrades.media_control = 1;
		expect(computeCashflow(s)).toBeGreaterThan(0);
	});
});

describe('interest blow-up', () => {
	it('calm below danger ratio', () => {
		const s = freshState();
		s.debt = DEFAULT_GLOBALS.baseDebtCeiling * 0.3;
		const r = computeInterestRate(s);
		expect(r).toBeCloseTo(DEFAULT_GLOBALS.baseInterestRate, 6);
	});

	it('explodes past danger ratio', () => {
		const s = freshState();
		s.debt = DEFAULT_GLOBALS.baseDebtCeiling * 0.95;
		const r = computeInterestRate(s);
		expect(r).toBeGreaterThan(DEFAULT_GLOBALS.baseInterestRate * 2);
	});

	it('creative accounting forces base rate', () => {
		const s = freshState();
		s.debt = DEFAULT_GLOBALS.baseDebtCeiling * 0.99;
		s.buffs = [{ skillId: 'creative_accounting', endsAt: s.lastTickAt + 30_000 }];
		const r = computeInterestRate(s);
		expect(r).toBeCloseTo(DEFAULT_GLOBALS.baseInterestRate, 6);
	});

	it('rate_cut softens beta', () => {
		const hot = freshState();
		hot.debt = DEFAULT_GLOBALS.baseDebtCeiling * 0.95;
		const cold = freshState();
		cold.debt = hot.debt;
		cold.upgrades.rate_cut = 3;
		expect(computeInterestRate(cold)).toBeLessThan(computeInterestRate(hot));
	});
});

describe('prestige', () => {
	it('zero below threshold', () => {
		const s = freshState();
		s.debt = 100_000;
		expect(prestigeGain(s)).toBe(0);
		expect(canPrestige(s)).toBe(false);
	});

	it('log formula at threshold+', () => {
		const s = freshState();
		s.debt = 10_000_000; // 10x base
		// log10(10)=1 → 1^1.2 * 1 * 1 = 1
		expect(prestigeGain(s)).toBe(1);
		expect(canPrestige(s)).toBe(true);
	});

	it('karma reduces gain', () => {
		const clean = freshState();
		clean.debt = 1e12;
		const dirty = freshState();
		dirty.debt = 1e12;
		dirty.auditKarma = 500; // K ≈ 1 → capped 0.9
		expect(prestigeGain(dirty)).toBeLessThan(prestigeGain(clean));
		expect(karmaPenalty(dirty)).toBeCloseTo(0.9);
	});

	it('audit exemption lowers effective K', () => {
		const s = freshState();
		s.auditKarma = 200;
		const k0 = karmaPenalty(s);
		s.upgrades.audit_exemption = 1;
		expect(karmaPenalty(s)).toBeLessThan(k0);
	});
});

describe('tick advance', () => {
	it('cash grows from cashflow when no debt', () => {
		const s = freshState();
		s.buyables.ppt_factory = 3;
		s.cash = 0;
		s.debt = 0;
		const before = s.cash;
		advance(s, 1000);
		expect(s.cash).toBeGreaterThan(before);
	});

	it('interest drains cash with high debt', () => {
		const s = freshState();
		s.debt = DEFAULT_GLOBALS.baseDebtCeiling * 0.99;
		s.cash = 1000;
		s.autoRoll = false;
		advance(s, 5000);
		expect(s.cash).toBeLessThan(1000);
	});

	it('autoRoll converts negative cash into debt', () => {
		const s = freshState();
		s.cash = -50;
		s.debt = 0;
		s.autoRoll = true;
		advance(s, 100);
		expect(s.cash).toBeGreaterThanOrEqual(0);
		expect(s.debt).toBeGreaterThan(0);
	});

	it('milestones unlock on debt thresholds', () => {
		const s = freshState();
		s.debt = 1_500_000;
		s.cash = 100;
		s.autoRoll = false;
		advance(s, 200);
		expect(s.milestones.series_a).toBe(true);
	});

	it('offline catch-up capped', () => {
		const s = freshState();
		s.buyables.ppt_factory = 1;
		s.lastTickAt = Date.now() - 100 * 60 * 60 * 1000; // 100h
		const { offlineMs } = catchUp(s, Date.now());
		expect(offlineMs).toBe(DEFAULT_GLOBALS.offlineCapMs);
	});

	it('bailout fires once when too_big_to_fail + liquidating', () => {
		const s = freshState();
		s.milestones.too_big_to_fail = true;
		s.bailoutUsed = false;
		s.buyables.ppt_factory = 5;
		s.autoRoll = false;
		// set debt AFTER assets so ceiling is final
		s.debt = computeDebtCeiling(s) + 100;
		s.cash = -100;
		const { bailout } = advance(s, 500);
		expect(bailout).toBe(true);
		expect(s.bailoutUsed).toBe(true);
		// second time no
		s.debt = computeDebtCeiling(s) + 100;
		s.cash = -100;
		const r2 = advance(s, 500);
		expect(r2.bailout).toBe(false);
	});
});
