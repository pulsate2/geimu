<script lang="ts">
	import { gameState, actions } from '$lib/engine/controller';
	import { BUYABLES, buyableCost, buyableOutput, isBuyableUnlocked, computeDebtCeiling } from '$lib/engine';
	import { fmt } from '$lib/engine/format';
	import Sprite from './Sprite.svelte';

	const s = $derived($gameState);

	function onBuy(id: (typeof BUYABLES)[number]['id']) {
		actions.buyBuyable(id);
	}

	function quickBorrow() {
		const ceil = computeDebtCeiling(s);
		const room = Math.max(0, ceil - s.debt);
		actions.borrow(Math.max(room * 0.25, 100));
	}

	function quickRepay() {
		actions.repay(Math.min(s.cash * 0.5, s.debt));
	}
</script>

<section class="panel">
	<h2 class="panel-title">LAYER 0 · 实体狂飙</h2>
	<p class="section-hint">借债购入重资产 → 抬高上限 → 滚更大的债。成本指数涨，产出跟不上利息时，就是升维的信号。</p>

	<div class="grid-2 tools">
		<button class="btn btn-primary" onclick={quickBorrow}>加杠杆</button>
		<button class="btn btn-ghost" onclick={quickRepay} disabled={s.cash <= 0 || s.debt <= 0}>还一点债</button>
	</div>

	<label class="auto">
		<input
			type="checkbox"
			checked={s.autoRoll}
			onchange={() => actions.toggleAutoRoll()}
		/>
		<span>自动滚存：现金为负时自动借债填坑</span>
	</label>

	{#if s.milestones.series_a}
		<div class="leverage">
			<span class="dim">债务拨盘</span>
			<div class="grid-2">
				<button
					class="btn"
					class:btn-safe={s.leverage === 0}
					onclick={() => actions.setLeverage(0)}
				>
					短期 · 息低限死
				</button>
				<button
					class="btn"
					class:btn-danger={s.leverage === 1}
					onclick={() => actions.setLeverage(1)}
				>
					长期 · 息高限宽
				</button>
			</div>
		</div>
	{/if}

	<div class="list">
		{#each BUYABLES as def (def.id)}
			{@const unlocked = isBuyableUnlocked(s, def.id)}
			{@const lvl = s.buyables[def.id] ?? 0}
			{@const cost = buyableCost(def, lvl)}
			{@const out = buyableOutput(def, lvl, s.outputMult)}
			{#if unlocked}
				<article class="card buyable">
					<div class="card-row">
						<Sprite name={def.icon} size={40} />
						<div class="body">
							<div class="name-row">
								<strong>{def.name}</strong>
								<span class="chip">Lv.{lvl}</span>
							</div>
							<p class="desc dim">{def.desc}</p>
							<div class="meta">
								<span class="neg">成本债 {fmt(cost)}</span>
								<span class="pos">产出 {fmt(out)}/秒</span>
								<span class="gold">上限 +{fmt(def.ceilingPerLevel)}</span>
							</div>
							<button class="btn btn-primary buy" onclick={() => onBuy(def.id)}>
								举债购入
							</button>
						</div>
					</div>
				</article>
			{:else}
				<article class="card buyable locked">
					<div class="card-row">
						<Sprite name={def.icon} size={40} />
						<div class="body">
							<strong class="mute">{def.name}</strong>
							<p class="desc mute">需要永久升级「媒体控制」解锁</p>
						</div>
					</div>
				</article>
			{/if}
		{/each}
	</div>
</section>

<style>
	.tools {
		margin-bottom: 10px;
	}
	.auto {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 13px;
		color: var(--text-dim);
		margin-bottom: 12px;
		user-select: none;
	}
	.auto input {
		width: 18px;
		height: 18px;
		accent-color: var(--gold);
	}
	.leverage {
		margin-bottom: 12px;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.list {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.buyable {
		padding: 12px;
	}
	.buyable.locked {
		opacity: 0.55;
	}
	.body {
		flex: 1;
		min-width: 0;
	}
	.name-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}
	.desc {
		font-size: 12px;
		margin: 4px 0 8px;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 12px;
		font-size: 12px;
		margin-bottom: 8px;
	}
	.buy {
		width: 100%;
	}
	.panel {
		padding: 14px;
	}
</style>
