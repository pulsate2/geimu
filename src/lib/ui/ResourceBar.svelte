<script lang="ts">
	import { gameState } from '$lib/engine/controller';
	import {
		computeCashflow,
		computeDebtCeiling,
		computeInterest,
		computeNetCashflow,
		creditRatio
	} from '$lib/engine';
	import { fmt, fmtSigned, fmtRate } from '$lib/engine/format';
	import Sprite from './Sprite.svelte';

	const s = $derived($gameState);
	const ceil = $derived(computeDebtCeiling(s));
	const ratio = $derived(creditRatio(s));
	const cashflow = $derived(computeCashflow(s));
	const interest = $derived(computeInterest(s));
	const net = $derived(computeNetCashflow(s));
	const pct = $derived(Math.min(100, ratio * 100));
	const meterClass = $derived(ratio >= 0.9 ? 'danger' : ratio >= 0.7 ? 'warn' : '');
</script>

<header class="res panel panel-gold">
	<div class="brand">
		<span class="logo">债海沉浮</span>
		<span class="run dim">第 {s.prestigeCount + 1} 周目</span>
	</div>

	<div class="grid">
		<div class="cell">
			<div class="stat-label"><Sprite name="cash" size={14} /> 现金</div>
			<div class="stat-value num" class:pos={s.cash >= 0} class:neg={s.cash < 0}>
				{fmt(s.cash)}
			</div>
		</div>
		<div class="cell">
			<div class="stat-label"><Sprite name="debt" size={14} /> 负债</div>
			<div class="stat-value num neg">{fmt(s.debt)}</div>
		</div>
		<div class="cell">
			<div class="stat-label">债务上限</div>
			<div class="stat-value num gold">{fmt(ceil)}</div>
		</div>
		<div class="cell">
			<div class="stat-label"><Sprite name="karma" size={14} /> 暴雷</div>
			<div class="stat-value num" style="color: var(--purple)">{fmt(s.auditKarma, 0)}</div>
		</div>
	</div>

	<div class="meter-block">
		<div class="meter-labels">
			<span class="dim">信用占用 {pct.toFixed(0)}%</span>
			<span class="num" class:pos={net >= 0} class:neg={net < 0}>{fmtSigned(net)}/秒</span>
		</div>
		<div class="meter {meterClass}" title="负债 / 上限">
			<i style="width: {pct}%"></i>
		</div>
		<div class="meter-sub dim">
			<span>现金流 {fmtRate(cashflow)}</span>
			<span>利息 {fmtRate(interest)}</span>
		</div>
	</div>
</header>

<style>
	.res {
		padding: 12px;
	}
	.brand {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		margin-bottom: 10px;
	}
	.logo {
		font-family: var(--font-pixel);
		font-size: 12px;
		color: var(--gold);
		text-shadow: 2px 2px 0 #000;
	}
	.run {
		font-size: 11px;
	}
	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px 12px;
		margin-bottom: 10px;
	}
	.cell .stat-label {
		display: flex;
		align-items: center;
		gap: 4px;
	}
	.meter-block {
		margin-top: 4px;
	}
	.meter-labels,
	.meter-sub {
		display: flex;
		justify-content: space-between;
		font-size: 11px;
		margin-bottom: 4px;
	}
	.meter-sub {
		margin-top: 4px;
		margin-bottom: 0;
	}
</style>
