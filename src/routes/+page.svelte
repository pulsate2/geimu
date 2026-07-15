<script lang="ts">
	import { onMount } from 'svelte';
	import { bootGame } from '$lib/engine/controller';
	import ResourceBar from '$lib/ui/ResourceBar.svelte';
	import BuyablesPanel from '$lib/ui/BuyablesPanel.svelte';
	import SkillsPanel from '$lib/ui/SkillsPanel.svelte';
	import PrestigePanel from '$lib/ui/PrestigePanel.svelte';
	import AccountPanel from '$lib/ui/AccountPanel.svelte';
	import Sprite from '$lib/ui/Sprite.svelte';

	type Tab = 'ops' | 'skills' | 'meta' | 'account';

	let tab = $state<Tab>('ops');
	let booting = $state(true);
	let bootMsg = $state('正在接入离岸账户…');
	let toasts = $state<string[]>([]);

	function toast(msg: string) {
		toasts = [...toasts, msg];
		setTimeout(() => {
			toasts = toasts.slice(1);
		}, 2800);
	}

	onMount(() => {
		void (async () => {
			try {
				const r = await bootGame();
				if (r.source === 'remote') toast('已从云端恢复存档');
				else if (r.source === 'local') toast('已加载本地存档');
				else toast('新玩家开局 · 种子资金已到账');
				if (r.bailout) toast('地方政府保护伞已注入纾困资金');
			} catch (e) {
				console.error(e);
				toast('同步失败，已进入离线模式');
			} finally {
				booting = false;
			}
		})();
	});
</script>

<svelte:head>
	<title>债海沉浮 · 金融挂机</title>
	<meta name="description" content="借贷、爆仓、重组——Profectus 式金融挂机。Cloudflare Pages + D1 多用户云存档。" />
</svelte:head>

{#if booting}
	<div class="boot-screen">
		<Sprite name="crown" size={64} />
		<h1>债海沉浮</h1>
		<p class="blink">{bootMsg}</p>
	</div>
{:else}
	<div class="toast-host" aria-live="polite">
		{#each toasts as t}
			<div class="toast">{t}</div>
		{/each}
	</div>

	<div class="app-shell">
		<div class="app-header">
			<ResourceBar />
		</div>

		<main class="app-main scroll-y">
			{#if tab === 'ops'}
				<BuyablesPanel />
			{:else if tab === 'skills'}
				<SkillsPanel />
			{:else if tab === 'meta'}
				<PrestigePanel />
			{:else}
				<AccountPanel />
			{/if}
		</main>

		<nav class="app-nav" aria-label="主导航">
			<button class:active={tab === 'ops'} onclick={() => (tab = 'ops')}>
				<Sprite name="ops" size={22} />
				实体
			</button>
			<button class:active={tab === 'skills'} onclick={() => (tab = 'skills')}>
				<Sprite name="skills" size={22} />
				魔幻
			</button>
			<button class:active={tab === 'meta'} onclick={() => (tab = 'meta')}>
				<Sprite name="meta" size={22} />
				重组
			</button>
			<button class:active={tab === 'account'} onclick={() => (tab = 'account')}>
				<Sprite name="bank" size={22} />
				账户
			</button>
		</nav>
	</div>
{/if}
