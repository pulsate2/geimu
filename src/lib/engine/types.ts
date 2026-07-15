/** Profectus-style finance idle — shared types */

export type BuyableId =
	| 'ppt_factory'
	| 'tier3_land'
	| 'shell_mna'
	| 'space_mining';

export type SkillId = 'creative_accounting' | 'synthetic_cdo' | 'layoff_ritual';

export type MilestoneId = 'series_a' | 'too_big_to_fail';

export type UpgradeId = 'revolving_door' | 'audit_exemption' | 'rate_cut' | 'media_control';

export interface BuyableDef {
	id: BuyableId;
	name: string;
	desc: string;
	icon: string;
	/** Base debt cost at level 0→1 */
	baseCost: number;
	/** Cost multiplier per level: base * growth^lvl */
	costGrowth: number;
	/** Base cashflow per second at level 1 */
	baseOutput: number;
	/** Output scales as baseOutput * level^outputExp */
	outputExp: number;
	/** How much this asset lifts the debt ceiling per level */
	ceilingPerLevel: number;
	/** Requires this Layer1 upgrade */
	requiresUpgrade?: UpgradeId;
}

export interface SkillDef {
	id: SkillId;
	name: string;
	desc: string;
	icon: string;
	/** Cooldown in seconds */
	cooldown: number;
	/** Duration in seconds (0 = instant) */
	duration: number;
	/** Audit karma gained on use */
	karmaCost: number;
}

export interface MilestoneDef {
	id: MilestoneId;
	name: string;
	desc: string;
	/** Debt threshold to unlock */
	debtThreshold: number;
}

export interface UpgradeDef {
	id: UpgradeId;
	name: string;
	desc: string;
	icon: string;
	/** Political capital cost */
	cost: number;
	/** Max purchase count (1 = permanent one-shot) */
	maxLevel: number;
}

export interface GameGlobals {
	/** Starting free cash */
	startCash: number;
	/** Base debt ceiling before assets/upgrades */
	baseDebtCeiling: number;
	/** Base interest rate (per second fraction of debt) */
	baseInterestRate: number;
	/** Credit ratio where interest starts exploding */
	creditDangerRatio: number;
	/** Exponent for interest blow-up past danger ratio */
	creditBeta: number;
	/** Prestige minimum debt */
	prestigeDebtBase: number;
	/** Prestige curve alpha */
	prestigeAlpha: number;
	/** Max audit karma penalty K (0..0.9) */
	maxKarmaPenalty: number;
	/** Karma → K scale: K = min(maxKarma, karma / karmaScale) */
	karmaScale: number;
	/** Offline catch-up cap (ms) */
	offlineCapMs: number;
	/** Tick slice (ms) */
	tickMs: number;
}

export interface ActiveBuff {
	skillId: SkillId;
	/** Absolute timestamp when buff ends */
	endsAt: number;
}

export interface GameState {
	version: 1;
	/** Wall-clock last processed (ms) */
	lastTickAt: number;
	/** Soft currency */
	cash: number;
	/** Core negative resource */
	debt: number;
	/** Semi-hidden: magic skill usage */
	auditKarma: number;
	/** Permanent meta currency from prestige */
	politicalCapital: number;
	/** Lifetime prestige count */
	prestigeCount: number;
	/** Lifetime max debt ever reached */
	lifetimeMaxDebt: number;
	/** Buyable levels keyed by id */
	buyables: Partial<Record<BuyableId, number>>;
	/** Skill last used timestamps */
	skillCooldowns: Partial<Record<SkillId, number>>;
	/** Unlocked milestones */
	milestones: Partial<Record<MilestoneId, boolean>>;
	/** Layer1 permanent upgrade levels */
	upgrades: Partial<Record<UpgradeId, number>>;
	/** Active temporary buffs */
	buffs: ActiveBuff[];
	/** Auto-roll debt when cash goes negative */
	autoRoll: boolean;
	/**
	 * Leverage dial (milestone-gated):
	 * 0 = short-term (lower interest, tighter ceiling mult)
	 * 1 = long-term (higher interest, wider ceiling mult)
	 */
	leverage: 0 | 1;
	/** Bailout already used this run */
	bailoutUsed: boolean;
	/** Permanent interest penalty from Synthetic CDO uses this run (absolute rate add) */
	cdoRatePenalty: number;
	/** Permanent output mult penalty from layoff (multiplicative, starts 1) */
	outputMult: number;
	/** Running prestige gain mult from Layer1 upgrades (base 1) */
	prestigeMult: number;
}

export interface TickSnapshot {
	cashflow: number;
	interest: number;
	net: number;
	debtCeiling: number;
	creditRatio: number;
	interestRate: number;
	canPrestige: boolean;
	nearLiquidation: boolean;
}
