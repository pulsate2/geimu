<script lang="ts">
	import { gameState, actions } from '$lib/engine/controller';
	import { SKILLS, MILESTONES } from '$lib/engine';
	import { fmt } from '$lib/engine/format';
	import Sprite from './Sprite.svelte';
	import type { SkillId } from '$lib/engine/types';

	const s = $derived($gameState);
	let now = $state(Date.now());

	$effect(() => {
		const t = setInterval(() => {
			now = Date.now();
		}, 250);
		return () => clearInterval(t);
	});

	function cdLeft(id: SkillId): number {
		const def = SKILLS.find((x) => x.id === id)!;
		const last = s.skillCooldowns[id] ?? 0;
		return Math.max(0, def.cooldown * 1000 - (now - last));
	}

	function onSkill(id: SkillId) {
		actions.useSkill(id);
	}
</script>

<section class="panel">
	<h2 class="panel-title">魔幻现实 · 主动技能</h2>
	<p class="section-hint">20% 魔幻。冷却长、代价高——用来在爆仓边缘硬拉一把。每次都会推高暴雷值。</p>

	<div class="list">
		{#each SKILLS as def (def.id)}
			{@const left = cdLeft(def.id)}
			{@const ready = left <= 0}
			{@const active = s.buffs.some((b) => b.skillId === def.id && b.endsAt > now)}
			<article class="card">
				<div class="card-row">
					<Sprite name={def.icon} size={40} />
					<div class="body">
						<div class="name-row">
							<strong>{def.name}</strong>
							{#if active}
								<span class="chip pos">生效中</span>
							{:else if !ready}
								<span class="chip mute">{Math.ceil(left / 1000)}s</span>
							{/if}
						</div>
						<p class="desc dim">{def.desc}</p>
						<div class="meta">
							<span style="color: var(--purple)">暴雷 +{def.karmaCost}</span>
							<span class="dim">CD {def.cooldown}s</span>
						</div>
						<button
							class="btn btn-danger"
							disabled={!ready}
							onclick={() => onSkill(def.id)}
						>
							{ready ? '施放' : '冷却中'}
						</button>
					</div>
				</div>
			</article>
		{/each}
	</div>
</section>

<section class="panel milestones">
	<h2 class="panel-title">里程碑 · 80% 现实</h2>
	{#each MILESTONES as m (m.id)}
		{@const done = !!s.milestones[m.id]}
		<div class="ms" class:done>
			<div class="ms-top">
				<strong>{m.name}</strong>
				<span class="chip" class:pos={done}>{done ? '已解锁' : fmt(m.debtThreshold)}</span>
			</div>
			<p class="dim">{m.desc}</p>
		</div>
	{/each}
	{#if s.milestones.too_big_to_fail}
		<p class="bailout" class:used={s.bailoutUsed}>
			{s.bailoutUsed ? '本周目纾困已使用' : '地方政府保护伞就绪（濒临破产时自动触发一次）'}
		</p>
	{/if}
</section>

<style>
	.panel {
		padding: 14px;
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
		gap: 8px;
	}
	.desc {
		font-size: 12px;
		margin: 4px 0 8px;
	}
	.meta {
		display: flex;
		gap: 12px;
		font-size: 12px;
		margin-bottom: 8px;
	}
	.btn {
		width: 100%;
	}
	.milestones {
		margin-top: 12px;
	}
	.ms {
		padding: 10px 0;
		border-bottom: 2px dashed var(--border);
	}
	.ms:last-of-type {
		border-bottom: none;
	}
	.ms.done strong {
		color: var(--green);
	}
	.ms-top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 4px;
	}
	.ms p {
		margin: 0;
		font-size: 12px;
	}
	.bailout {
		margin: 8px 0 0;
		font-size: 12px;
		color: var(--gold);
	}
	.bailout.used {
		color: var(--text-mute);
	}
</style>
