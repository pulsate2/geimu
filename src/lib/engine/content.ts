import type {
	BuyableDef,
	BuyableId,
	MilestoneDef,
	SkillDef,
	UpgradeDef
} from './types';

export const BUYABLES: BuyableDef[] = [
	{
		id: 'ppt_factory',
		name: 'PPT造车工坊',
		desc: '用幻灯片画出来的流水线。便宜，现金流起步。',
		icon: 'factory',
		baseCost: 100,
		costGrowth: 1.5,
		baseOutput: 2,
		outputExp: 1.5,
		ceilingPerLevel: 80
	},
	{
		id: 'tier3_land',
		name: '三线城市地皮',
		desc: '荒地上插旗。大幅抬升债务上限，中等现金流。',
		icon: 'land',
		baseCost: 1_000,
		costGrowth: 1.55,
		baseOutput: 8,
		outputExp: 1.45,
		ceilingPerLevel: 2_500
	},
	{
		id: 'shell_mna',
		name: '跨国并购空壳',
		desc: '资产泡沫机器。极高上限，几乎不产现金。',
		icon: 'shell',
		baseCost: 50_000,
		costGrowth: 1.65,
		baseOutput: 5,
		outputExp: 1.2,
		ceilingPerLevel: 80_000
	},
	{
		id: 'space_mining',
		name: '太空挖矿计划',
		desc: '媒体控制后解锁。星际负债的终极形态。',
		icon: 'rocket',
		baseCost: 5_000_000,
		costGrowth: 1.7,
		baseOutput: 200,
		outputExp: 1.6,
		ceilingPerLevel: 2_000_000,
		requiresUpgrade: 'media_control'
	}
];

export const SKILLS: SkillDef[] = [
	{
		id: 'creative_accounting',
		name: '财务造假护盾',
		desc: '30 秒内强制按最低基准利率计息，无视信用评级恶化。',
		icon: 'shield',
		cooldown: 90,
		duration: 30,
		karmaCost: 50
	},
	{
		id: 'synthetic_cdo',
		name: '薛定谔的坏账',
		desc: '瞬间抹除 10% 账面负债（转移给散户）。本周目利率永久 +0.5%/分。',
		icon: 'cdo',
		cooldown: 120,
		duration: 0,
		karmaCost: 80
	},
	{
		id: 'layoff_ritual',
		name: '裁员祭天阵法',
		desc: '瞬间获得约 5 分钟净现金流的现金。所有资产产出永久 -15%。',
		icon: 'ritual',
		cooldown: 180,
		duration: 0,
		karmaCost: 40
	}
];

export const MILESTONES: MilestoneDef[] = [
	{
		id: 'series_a',
		name: 'A轮融资',
		desc: '负债破 100 万。解锁短/长期债务拨盘，调节杠杆。',
		debtThreshold: 1_000_000
	},
	{
		id: 'too_big_to_fail',
		name: '大而不倒',
		desc: '负债破 1 亿。本周目首次濒临破产时自动现金纾困一次。',
		debtThreshold: 100_000_000
	}
];

export const UPGRADES: UpgradeDef[] = [
	{
		id: 'revolving_door',
		name: '旋转门',
		desc: '基础债务上限 ×11（+1000%）。政商旋转，规则改写。',
		icon: 'door',
		cost: 1,
		maxLevel: 3
	},
	{
		id: 'audit_exemption',
		name: '审计豁免',
		desc: '魔幻技能产生的暴雷值 -50%（可叠加）。',
		icon: 'audit',
		cost: 2,
		maxLevel: 2
	},
	{
		id: 'rate_cut',
		name: '降息通道',
		desc: '信用评级恶化时利率飙升曲线变缓，死亡螺旋来得更晚。',
		icon: 'rate',
		cost: 3,
		maxLevel: 3
	},
	{
		id: 'media_control',
		name: '媒体控制',
		desc: '解锁更高阶重资产「太空挖矿计划」。',
		icon: 'media',
		cost: 5,
		maxLevel: 1
	}
];

export function getBuyable(id: BuyableId): BuyableDef | undefined {
	return BUYABLES.find((b) => b.id === id);
}

export function getSkill(id: string) {
	return SKILLS.find((s) => s.id === id);
}

export function getUpgrade(id: string) {
	return UPGRADES.find((u) => u.id === id);
}

export function getMilestone(id: string) {
	return MILESTONES.find((m) => m.id === id);
}
