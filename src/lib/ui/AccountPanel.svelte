<script lang="ts">
	import { gameState, actions } from '$lib/engine/controller';
	import { fmt } from '$lib/engine/format';
	import Sprite from './Sprite.svelte';

	const s = $derived($gameState);

	let confirmReset = $state(false);
	let resetting = $state(false);
	let statusMsg = $state('');

	function save() {
		actions.manualSave();
		statusMsg = '已触发云同步';
		setTimeout(() => {
			if (statusMsg === '已触发云同步') statusMsg = '';
		}, 2000);
	}

	function openReset() {
		confirmReset = true;
		statusMsg = '';
	}

	function cancelReset() {
		if (resetting) return;
		confirmReset = false;
	}

	async function confirmHardReset() {
		if (resetting) return;
		resetting = true;
		statusMsg = '正在清算账户…';
		try {
			await actions.hardReset();
			statusMsg = '已重开 · 种子资金已到账';
			confirmReset = false;
		} catch (e) {
			console.error(e);
			statusMsg = '重开失败，请重试';
		} finally {
			resetting = false;
		}
	}
</script>

<section class="panel">
	<h2 class="panel-title">账户与同步</h2>
	<p class="section-hint">多用户云存档（Cloudflare D1）。本机自动保存，并每 30 秒 / 切后台时推送到云端。</p>

	<div class="rows">
		<div class="row">
			<span class="dim">周目</span>
			<span class="num">{s.prestigeCount + 1}</span>
		</div>
		<div class="row">
			<span class="dim">政商资本</span>
			<span class="gold num">{fmt(s.politicalCapital, 0)}</span>
		</div>
		<div class="row">
			<span class="dim">产出效率</span>
			<span class="num">×{s.outputMult.toFixed(2)}</span>
		</div>
		<div class="row">
			<span class="dim">CDO 利率惩罚</span>
			<span class="neg num">+{(s.cdoRatePenalty * 6000).toFixed(2)}%/分</span>
		</div>
	</div>

	<button class="btn btn-safe" onclick={save} disabled={resetting}>立即云同步</button>

	<div class="danger-zone">
		<h3 class="danger-title">危险操作</h3>
		<p class="section-hint">
			「重开游戏」会清空本局进度、破产重组次数、政商资本与永久升级，并覆盖云端存档。与「破产重组」不同——什么都留不下。
		</p>

		{#if !confirmReset}
			<button class="btn btn-danger" onclick={openReset} disabled={resetting}>重开游戏</button>
		{:else}
			<div class="confirm-box">
				<p class="warn">确认抹掉全部进度？此操作不可撤销。</p>
				<div class="confirm-actions">
					<button class="btn btn-ghost" onclick={cancelReset} disabled={resetting}>取消</button>
					<button class="btn btn-danger" onclick={confirmHardReset} disabled={resetting}>
						{resetting ? '清算中…' : '确认重开'}
					</button>
				</div>
			</div>
		{/if}

		{#if statusMsg}
			<p class="status" class:ok={statusMsg.includes('已')} class:err={statusMsg.includes('失败')}>
				{statusMsg}
			</p>
		{/if}
	</div>

	<div class="lore">
		<div class="card-row">
			<Sprite name="bank" size={36} />
			<div>
				<strong>玩法心法</strong>
				<p class="dim">
					借贷 → 买资产 → 现金流 → 抬上限 → 借更多。利息最终会吃掉一切——那时点「破产重组」，把崩盘炼成政商资本。
				</p>
			</div>
		</div>
	</div>
</section>

<style>
	.panel {
		padding: 14px;
	}
	.rows {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-bottom: 14px;
	}
	.row {
		display: flex;
		justify-content: space-between;
		padding: 8px 10px;
		background: var(--bg-panel-2);
		border: 2px solid var(--border);
		font-size: 13px;
	}
	.btn {
		width: 100%;
		margin-bottom: 16px;
	}
	.danger-zone {
		margin-bottom: 16px;
		padding: 12px;
		border: 2px solid var(--neg, #c44);
		background: color-mix(in srgb, var(--neg, #c44) 12%, var(--bg-panel-2));
	}
	.danger-title {
		margin: 0 0 6px;
		font-size: 13px;
		color: var(--neg, #f66);
		letter-spacing: 0.04em;
	}
	.danger-zone .section-hint {
		margin-bottom: 10px;
	}
	.danger-zone .btn {
		margin-bottom: 0;
	}
	.confirm-box {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.warn {
		margin: 0;
		font-size: 12px;
		color: var(--gold, #fc6);
	}
	.confirm-actions {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}
	.confirm-actions .btn {
		margin-bottom: 0;
	}
	.status {
		margin: 10px 0 0;
		font-size: 12px;
	}
	.status.ok {
		color: var(--green, #6c6);
	}
	.status.err {
		color: var(--red, #f66);
	}
	.lore {
		padding-top: 4px;
	}
	.lore p {
		margin: 4px 0 0;
		font-size: 12px;
	}
</style>
