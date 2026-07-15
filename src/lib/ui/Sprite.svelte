<script lang="ts">
	type IconName =
		| 'factory'
		| 'land'
		| 'shell'
		| 'rocket'
		| 'shield'
		| 'cdo'
		| 'ritual'
		| 'door'
		| 'audit'
		| 'rate'
		| 'media'
		| 'cash'
		| 'debt'
		| 'karma'
		| 'crown'
		| 'ops'
		| 'skills'
		| 'meta'
		| 'bank';

	interface Props {
		name: IconName | string;
		size?: number;
	}

	let { name, size = 32 }: Props = $props();

	/** 16×16 pixel art as inline SVG paths (grid rects) */
	const SPRITES: Record<string, string> = {
		factory: `
			<rect x="1" y="10" width="14" height="5" fill="#6a5a4a"/>
			<rect x="2" y="6" width="5" height="4" fill="#8a7a6a"/>
			<rect x="8" y="4" width="6" height="6" fill="#7a6a5a"/>
			<rect x="9" y="2" width="2" height="2" fill="#555"/>
			<rect x="12" y="1" width="2" height="3" fill="#555"/>
			<rect x="3" y="7" width="1" height="1" fill="#e8b86d"/>
			<rect x="5" y="7" width="1" height="1" fill="#e8b86d"/>
			<rect x="10" y="6" width="1" height="1" fill="#7ab0e0"/>
			<rect x="12" y="6" width="1" height="1" fill="#7ab0e0"/>
			<rect x="4" y="12" width="2" height="3" fill="#3a3028"/>
		`,
		land: `
			<rect x="0" y="11" width="16" height="5" fill="#4a7a3a"/>
			<rect x="0" y="10" width="16" height="1" fill="#6a9a4a"/>
			<rect x="2" y="7" width="1" height="3" fill="#8a6030"/>
			<rect x="1" y="6" width="3" height="1" fill="#c04040"/>
			<rect x="5" y="8" width="2" height="2" fill="#c8b070"/>
			<rect x="9" y="9" width="3" height="1" fill="#a09060"/>
			<rect x="12" y="5" width="1" height="5" fill="#8a6030"/>
			<rect x="11" y="4" width="3" height="1" fill="#c04040"/>
		`,
		shell: `
			<rect x="2" y="4" width="12" height="9" fill="#3a4a6a"/>
			<rect x="3" y="5" width="10" height="7" fill="#2a3a55"/>
			<rect x="4" y="6" width="2" height="2" fill="#7ab0e0"/>
			<rect x="7" y="6" width="2" height="2" fill="#7ab0e0"/>
			<rect x="10" y="6" width="2" height="2" fill="#7ab0e0"/>
			<rect x="4" y="9" width="8" height="1" fill="#e8b86d"/>
			<rect x="6" y="2" width="4" height="2" fill="#5a6a8a"/>
			<rect x="1" y="12" width="2" height="2" fill="#2a2a3a"/>
			<rect x="13" y="12" width="2" height="2" fill="#2a2a3a"/>
		`,
		rocket: `
			<rect x="7" y="1" width="2" height="2" fill="#e07a7a"/>
			<rect x="6" y="3" width="4" height="8" fill="#c0c8d8"/>
			<rect x="7" y="4" width="2" height="2" fill="#7ab0e0"/>
			<rect x="4" y="8" width="2" height="3" fill="#e07a7a"/>
			<rect x="10" y="8" width="2" height="3" fill="#e07a7a"/>
			<rect x="6" y="11" width="4" height="2" fill="#e8b86d"/>
			<rect x="7" y="13" width="2" height="2" fill="#e07030"/>
		`,
		shield: `
			<rect x="3" y="2" width="10" height="2" fill="#e8b86d"/>
			<rect x="2" y="4" width="12" height="7" fill="#4a6a9a"/>
			<rect x="3" y="11" width="10" height="2" fill="#3a5a8a"/>
			<rect x="5" y="13" width="6" height="1" fill="#2a4a7a"/>
			<rect x="7" y="6" width="2" height="4" fill="#e8b86d"/>
			<rect x="5" y="7" width="6" height="2" fill="#e8b86d"/>
		`,
		cdo: `
			<rect x="1" y="3" width="6" height="8" fill="#5a3a6a"/>
			<rect x="5" y="5" width="6" height="8" fill="#3a5a6a"/>
			<rect x="9" y="4" width="6" height="8" fill="#6a4a3a"/>
			<rect x="2" y="4" width="4" height="1" fill="#b48ae0"/>
			<rect x="6" y="6" width="4" height="1" fill="#7ab0e0"/>
			<rect x="10" y="5" width="4" height="1" fill="#e8b86d"/>
			<rect x="3" y="14" width="10" height="1" fill="#e07a7a"/>
		`,
		ritual: `
			<rect x="7" y="2" width="2" height="10" fill="#8a6030"/>
			<rect x="4" y="4" width="8" height="2" fill="#c04040"/>
			<rect x="5" y="6" width="6" height="1" fill="#e07070"/>
			<rect x="3" y="12" width="10" height="2" fill="#4a3a2a"/>
			<rect x="2" y="14" width="12" height="1" fill="#3a2a1a"/>
			<rect x="6" y="8" width="1" height="1" fill="#e8b86d"/>
			<rect x="9" y="9" width="1" height="1" fill="#e8b86d"/>
		`,
		door: `
			<rect x="3" y="1" width="10" height="14" fill="#5a4030"/>
			<rect x="4" y="2" width="8" height="12" fill="#3a2818"/>
			<rect x="5" y="3" width="3" height="4" fill="#2a1a10"/>
			<rect x="9" y="3" width="2" height="4" fill="#2a1a10"/>
			<rect x="5" y="8" width="6" height="5" fill="#2a1a10"/>
			<rect x="10" y="9" width="1" height="1" fill="#e8b86d"/>
		`,
		audit: `
			<rect x="3" y="2" width="10" height="12" fill="#d8d0c0"/>
			<rect x="4" y="3" width="8" height="1" fill="#e07a7a"/>
			<rect x="4" y="5" width="6" height="1" fill="#6a6050"/>
			<rect x="4" y="7" width="7" height="1" fill="#6a6050"/>
			<rect x="4" y="9" width="5" height="1" fill="#6a6050"/>
			<rect x="9" y="10" width="4" height="4" fill="#7ec8a3"/>
			<rect x="10" y="11" width="1" height="2" fill="#1a1220"/>
			<rect x="11" y="12" width="1" height="1" fill="#1a1220"/>
		`,
		rate: `
			<rect x="2" y="12" width="12" height="2" fill="#4a3560"/>
			<rect x="3" y="10" width="2" height="2" fill="#7ab0e0"/>
			<rect x="6" y="7" width="2" height="5" fill="#7ec8a3"/>
			<rect x="9" y="4" width="2" height="8" fill="#e8b86d"/>
			<rect x="12" y="2" width="2" height="10" fill="#e07a7a"/>
			<rect x="1" y="3" width="1" height="9" fill="#6e5c7a"/>
			<rect x="1" y="12" width="14" height="1" fill="#6e5c7a"/>
		`,
		media: `
			<rect x="1" y="3" width="14" height="9" fill="#2a3a4a"/>
			<rect x="2" y="4" width="12" height="7" fill="#1a2838"/>
			<rect x="3" y="5" width="4" height="3" fill="#e07a7a"/>
			<rect x="8" y="5" width="5" height="1" fill="#a898b0"/>
			<rect x="8" y="7" width="4" height="1" fill="#a898b0"/>
			<rect x="5" y="12" width="6" height="1" fill="#4a3560"/>
			<rect x="4" y="13" width="8" height="1" fill="#3a2850"/>
		`,
		cash: `
			<rect x="2" y="4" width="12" height="8" fill="#3d7a5c"/>
			<rect x="3" y="5" width="10" height="6" fill="#7ec8a3"/>
			<rect x="7" y="6" width="2" height="4" fill="#1a4030"/>
			<rect x="5" y="7" width="6" height="2" fill="#1a4030"/>
		`,
		debt: `
			<rect x="2" y="4" width="12" height="8" fill="#8a3a3a"/>
			<rect x="3" y="5" width="10" height="6" fill="#e07a7a"/>
			<rect x="5" y="7" width="6" height="2" fill="#3a1010"/>
		`,
		karma: `
			<rect x="6" y="1" width="4" height="2" fill="#b48ae0"/>
			<rect x="4" y="3" width="8" height="8" fill="#6a3a8a"/>
			<rect x="5" y="4" width="6" height="6" fill="#b48ae0"/>
			<rect x="7" y="6" width="2" height="2" fill="#1a1220"/>
			<rect x="3" y="11" width="10" height="2" fill="#4a2860"/>
			<rect x="5" y="13" width="6" height="2" fill="#3a1a50"/>
		`,
		crown: `
			<rect x="2" y="6" width="12" height="6" fill="#e8b86d"/>
			<rect x="2" y="3" width="2" height="3" fill="#e8b86d"/>
			<rect x="7" y="2" width="2" height="4" fill="#e8b86d"/>
			<rect x="12" y="3" width="2" height="3" fill="#e8b86d"/>
			<rect x="4" y="8" width="2" height="2" fill="#b48ae0"/>
			<rect x="7" y="8" width="2" height="2" fill="#7ab0e0"/>
			<rect x="10" y="8" width="2" height="2" fill="#e07a7a"/>
			<rect x="3" y="12" width="10" height="2" fill="#b8894a"/>
		`,
		ops: `
			<rect x="2" y="3" width="12" height="10" fill="#3a2850"/>
			<rect x="3" y="4" width="4" height="3" fill="#e8b86d"/>
			<rect x="8" y="4" width="5" height="1" fill="#a898b0"/>
			<rect x="8" y="6" width="4" height="1" fill="#a898b0"/>
			<rect x="3" y="9" width="10" height="2" fill="#7ec8a3"/>
		`,
		skills: `
			<rect x="6" y="1" width="4" height="4" fill="#e8b86d"/>
			<rect x="4" y="5" width="8" height="6" fill="#b48ae0"/>
			<rect x="5" y="6" width="6" height="4" fill="#6a3a8a"/>
			<rect x="7" y="7" width="2" height="2" fill="#f2e8d8"/>
			<rect x="3" y="11" width="10" height="3" fill="#4a3560"/>
		`,
		meta: `
			<rect x="3" y="2" width="10" height="3" fill="#e8b86d"/>
			<rect x="2" y="5" width="12" height="8" fill="#3a2850"/>
			<rect x="4" y="7" width="2" height="4" fill="#b48ae0"/>
			<rect x="7" y="7" width="2" height="4" fill="#7ab0e0"/>
			<rect x="10" y="7" width="2" height="4" fill="#7ec8a3"/>
		`,
		bank: `
			<rect x="1" y="6" width="14" height="8" fill="#4a4030"/>
			<rect x="2" y="3" width="12" height="3" fill="#e8b86d"/>
			<rect x="7" y="1" width="2" height="2" fill="#e8b86d"/>
			<rect x="3" y="7" width="2" height="5" fill="#2a2418"/>
			<rect x="7" y="7" width="2" height="5" fill="#2a2418"/>
			<rect x="11" y="7" width="2" height="5" fill="#2a2418"/>
		`
	};

	const body = $derived(SPRITES[name] ?? SPRITES.cash);
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 16 16"
	shape-rendering="crispEdges"
	aria-hidden="true"
	class="sprite"
>
	{@html body}
</svg>

<style>
	.sprite {
		image-rendering: pixelated;
		flex-shrink: 0;
		display: block;
	}
</style>
