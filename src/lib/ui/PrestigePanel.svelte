<script lang="ts">
	import { gameState, actions } from '$lib/engine/controller';
	import { UPGRADES, prestigeGain, canPrestige, karmaPenalty, DEFAULT_GLOBALS } from '$lib/engine';
	import { fmt } from '$lib/engine/format';
	import Sprite from './Sprite.svelte';
	import type { UpgradeId } from '$lib/engine/types';

	const s = $derived($gameState);
	const gain = $derived(prestigeGain(s));
	const ready = $derived(canPrestige(s));
	const K = $derived(karmaPenalty(s));

	let lastGain = $state(0);
	let showGain = $state(false);

	function onPrestige() {
		const r = actions.prestige();
		if (r.ok) {
			lastGain = r.gained;
			showGain = true;
			setTimeout(() => (showGain = false), 3200);
		}
	}

	function onUpgrade(id: UpgradeId) {
		actions.buyLayer1Upgrade(id);
	}
</script>

<section class="panel panel-gold">
	<h2 class="panel-title">LAYER 1 · 破产重组</h2>
	<p class="section-hint">
		当债务彻底失控，引爆虚拟经济体。离岸账户把债务炼成
		<strong class="gold">政商资本</strong>——永久篡改规则的硬通货。
	</p>

	<div class="stats grid-2">
		<div>
			<div class="stat-label">政商资本</div>
			<div class="stat-value gold num">{fmt(s.politicalCapital, 0)}</div>
		</div>
		<div>
			<div class="stat-label">历史最高负债</div>
			<div class="stat-value num">{fmt(s.lifetimeMaxDebt)}</div>
		</div>
		<div>
			<div class="stat-label">暴雷惩罚 K</div>
			<div class="stat-value num" style="color: var(--purple)">{(K * 100).toFixed(0)}%</div>
		</div>
		<div>
			<div class="stat-label">转生收益倍率</div>
			<div class="stat-value num">×{s.prestigeMult.toFixed(2)}</div>
		</div>
	</div>

	<div class="prestige-box">
		<div class="gain-line">
			<span class="dim">爆雷可获政商资本</span>
			<span class="stat-value gold num">{ready ? fmt(gain, 0) : '—'}</span>
		</div>
		<p class="formula mute">
			P = ⌊(log₁₀(D / {fmt(DEFAULT_GLOBALS.prestigeDebtBase)}))^{DEFAULT_GLOBALS.prestigeAlpha} × (1−K) × M⌋
		</p>
		<p class="req dim">
			门槛：负债 ≥ {fmt(DEFAULT_GLOBALS.prestigeDebtBase)}
			{#if s.debt < DEFAULT_GLOBALS.prestigeDebtBase}
				（还差 {fmt(DEFAULT_GLOBALS.prestigeDebtBase - s.debt)}）
			{/if}
		</p>
		<button class="btn btn-danger prestige" disabled={!ready} onclick={onPrestige}>
			{ready ? '引爆 · 破产重组' : '未达爆雷门槛'}
		</button>
		{#if showGain}
			<p class="gain-toast pos">重组成功！政商资本 +{fmt(lastGain, 0)}</p>
		{/if}
	</div>
</section>

<section class="panel">
	<h2 class="panel-title">永久升级 · 篡改规则</h2>
	<p class="section-hint">消耗政商资本。效果跨周目保留。</p>

	<div class="list">
		{#each UPGRADES as def (def.id)}
			{@const lvl = s.upgrades[def.id] ?? 0}
			{@const maxed = lvl >= def.maxLevel}
			{@const cost = def.cost * (lvl + 1)}
			{@const can = !maxed && s.politicalCapital >= cost}
			<article class="card">
				<div class="card-row">
					<Sprite name={def.icon} size={40} />
					<div class="body">
						<div class="name-row">
							<strong>{def.name}</strong>
							<span class="chip">{maxed ? 'MAX' : `${lvl}/${def.maxLevel}`}</span>
						</div>
						<p class="desc dim">{def.desc}</p>
						<button
							class="btn btn-primary"
							disabled={!can}
							onclick={() => onUpgrade(def.id as UpgradeId)}
						>
							{maxed ? '已满级' : `购买 · ${cost} 政商`}
						</button>
					</div>
				</div>
			</article>
		{/each}
	</div>
</section>

<section class="panel outlook">
	<h2 class="panel-title">LAYER 2 · 展望</h2>
	<p class="dim">
		政商资本积累到一定程度后，你将不再下场借钱，而是成为
		<strong>规则制定者</strong>：以铸币权为货币，向虚拟 AI 企业放贷，用降息吹泡沫、加息刺破泡沫，周期性收割。
	</p>
	<p class="mute">（后续版本解锁）</p>
</section>

<style>
	.panel {
		padding: 14px;
	}
	.stats {
		margin-bottom: 14px;
	}
	.prestige-box {
		padding: 12px;
		background: var(--bg-panel-2);
		border: 2px solid var(--red-dim);
	}
	.gain-line {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-bottom: 8px;
	}
	.formula {
		font-size: 10px;
		word-break: break-all;
		margin: 0 0 6px;
	}
	.req {
		font-size: 12px;
		margin: 0 0 10px;
	}
	.prestige {
		width: 100%;
	}
	.gain-toast {
		text-align: center;
		margin: 10px 0 0;
		font-family: var(--font-pixel);
		font-size: 10px;
	}
	.list {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.body {
		flex: 1;
	}
	.name-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.desc {
		font-size: 12px;
		margin: 4px 0 8px;
	}
	.btn {
		width: 100%;
	}
	.outlook {
		margin-top: 0;
	}
	.outlook p {
		font-size: 13px;
		margin: 0 0 8px;
	}
</style>
