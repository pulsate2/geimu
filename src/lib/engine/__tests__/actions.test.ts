import { describe, it, expect, beforeEach } from 'vitest';
import {
	replaceState,
	buyBuyable,
	useSkill,
	prestige,
	buyLayer1Upgrade,
	borrow,
	getSnapshot,
	hardReset
} from '../actions';
import { freshState } from '../state';
import { DEFAULT_GLOBALS } from '../format';
import { prestigeGain } from '../formulas';

beforeEach(() => {
	replaceState(freshState());
});

describe('actions', () => {
	it('borrow increases debt and cash within ceiling', () => {
		const ok = borrow(1000);
		expect(ok).toBe(true);
		const s = getSnapshot();
		expect(s.debt).toBe(1000);
		expect(s.cash).toBe(DEFAULT_GLOBALS.startCash + 1000);
	});

	it('buyBuyable levels up and adds debt', () => {
		borrow(500);
		const ok = buyBuyable('ppt_factory');
		expect(ok).toBe(true);
		const s = getSnapshot();
		expect(s.buyables.ppt_factory).toBe(1);
		expect(s.debt).toBeGreaterThan(500);
	});

	it('synthetic CDO wipes 10% debt and raises rate penalty', () => {
		borrow(1000);
		const before = getSnapshot().debt;
		expect(useSkill('synthetic_cdo')).toBe(true);
		const s = getSnapshot();
		expect(s.debt).toBeCloseTo(before * 0.9);
		expect(s.cdoRatePenalty).toBeGreaterThan(0);
		expect(s.auditKarma).toBeGreaterThan(0);
		// cooldown blocks
		expect(useSkill('synthetic_cdo')).toBe(false);
	});

	it('layoff ritual grants cash and cuts outputMult', () => {
		buyBuyable('ppt_factory');
		buyBuyable('ppt_factory');
		const ok = useSkill('layoff_ritual');
		expect(ok).toBe(true);
		const s = getSnapshot();
		expect(s.outputMult).toBeCloseTo(0.85);
		expect(s.cash).toBeGreaterThan(DEFAULT_GLOBALS.startCash);
	});

	it('prestige resets run and grants political capital', () => {
		const s0 = freshState();
		s0.debt = 50_000_000;
		s0.buyables.ppt_factory = 10;
		s0.auditKarma = 0;
		s0.upgrades.revolving_door = 1;
		replaceState(s0);
		const expected = prestigeGain(getSnapshot());
		const r = prestige();
		expect(r.ok).toBe(true);
		expect(r.gained).toBe(expected);
		const s = getSnapshot();
		expect(s.debt).toBe(0);
		expect(s.buyables.ppt_factory).toBeUndefined();
		expect(s.politicalCapital).toBe(expected);
		expect(s.prestigeCount).toBe(1);
		expect(s.upgrades.revolving_door).toBe(1);
	});

	it('layer1 upgrade spends PC', () => {
		const s0 = freshState();
		s0.politicalCapital = 10;
		replaceState(s0);
		expect(buyLayer1Upgrade('revolving_door')).toBe(true);
		const s = getSnapshot();
		expect(s.upgrades.revolving_door).toBe(1);
		expect(s.politicalCapital).toBe(9);
	});

	it('hardReset wipes run and meta (unlike prestige)', () => {
		const s0 = freshState();
		s0.debt = 1_000_000;
		s0.cash = 50;
		s0.buyables.ppt_factory = 8;
		s0.politicalCapital = 42;
		s0.prestigeCount = 3;
		s0.upgrades.revolving_door = 2;
		s0.outputMult = 0.5;
		s0.milestones.series_a = true;
		replaceState(s0);

		hardReset();
		const s = getSnapshot();
		const base = freshState(s.lastTickAt);
		expect(s.debt).toBe(0);
		expect(s.cash).toBe(base.cash);
		expect(s.buyables).toEqual({});
		expect(s.politicalCapital).toBe(0);
		expect(s.prestigeCount).toBe(0);
		expect(s.upgrades).toEqual({});
		expect(s.outputMult).toBe(1);
		expect(s.milestones).toEqual({});
	});
});
