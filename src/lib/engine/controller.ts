import {
	gameState,
	tickOnce,
	buyBuyable,
	useSkill,
	setLeverage,
	toggleAutoRoll,
	prestige,
	buyLayer1Upgrade,
	borrow,
	repay,
	exportPayload,
	getSnapshot
} from '$lib/engine/actions';
import { DEFAULT_GLOBALS } from '$lib/engine/format';
import { syncOnLoad, attachAutoSync, manualSave, schedulePush, hardResetGame } from '$lib/game/sync';

let loopId: ReturnType<typeof setInterval> | null = null;
let booted = false;

export type BootResult = {
	source: 'local' | 'remote' | 'fresh';
	bailout: boolean;
};

export async function bootGame(): Promise<BootResult> {
	if (booted) return { source: 'local', bailout: false };
	booted = true;

	const sync = await syncOnLoad();
	// one catch-up tick (loadFromPayload already catches up; this is a no-op if fresh)
	const { bailout } = tickOnce();
	startLoop();
	attachAutoSync();
	return { source: sync.source, bailout };
}

export function startLoop(): void {
	if (loopId) return;
	loopId = setInterval(() => {
		tickOnce();
	}, DEFAULT_GLOBALS.tickMs);
}

export function stopLoop(): void {
	if (loopId) {
		clearInterval(loopId);
		loopId = null;
	}
}

function afterAction(): void {
	schedulePush(1200);
}

export const actions = {
	buyBuyable: (id: Parameters<typeof buyBuyable>[0]) => {
		const ok = buyBuyable(id);
		if (ok) afterAction();
		return ok;
	},
	useSkill: (id: Parameters<typeof useSkill>[0]) => {
		const ok = useSkill(id);
		if (ok) afterAction();
		return ok;
	},
	setLeverage: (m: 0 | 1) => {
		setLeverage(m);
		afterAction();
	},
	toggleAutoRoll: () => {
		toggleAutoRoll();
		afterAction();
	},
	prestige: () => {
		const r = prestige();
		if (r.ok) afterAction();
		return r;
	},
	buyLayer1Upgrade: (id: Parameters<typeof buyLayer1Upgrade>[0]) => {
		const ok = buyLayer1Upgrade(id);
		if (ok) afterAction();
		return ok;
	},
	borrow: (n: number) => {
		const ok = borrow(n);
		if (ok) afterAction();
		return ok;
	},
	repay: (n: number) => {
		const ok = repay(n);
		if (ok) afterAction();
		return ok;
	},
	manualSave,
	/** Full new game — wipes prestige meta too. Async (cloud overwrite). */
	hardReset: () => hardResetGame()
};

export { gameState, exportPayload, getSnapshot };
