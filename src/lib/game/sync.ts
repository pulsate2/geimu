import { exportPayload, loadFromPayload, getSnapshot, hardReset as hardResetState } from '$lib/engine/actions';
import { readLocalMeta, saveLocal, getOrCreateDeviceId, clearLocal } from './save';
import { pullSave, pushSave, registerDevice } from './cloud';

let deviceId: string | null = null;
let remoteUpdatedAt: number | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let autoSyncAttached = false;

/** Last-write-wins merge: pick the newer of local vs remote by updatedAt */
export async function syncOnLoad(): Promise<{
	source: 'local' | 'remote' | 'fresh';
	offlineMsHint: number;
}> {
	deviceId = await registerDevice();
	const local = readLocalMeta();
	const remote = await pullSave(deviceId);

	if (!local && !remote) {
		// fresh — updatedAt always unix seconds (matches D1)
		const payload = exportPayload();
		const now = Math.floor(Date.now() / 1000);
		saveLocal(payload, now);
		remoteUpdatedAt = null;
		return { source: 'fresh', offlineMsHint: 0 };
	}

	if (local && remote) {
		if (remote.updated_at > local.updatedAt) {
			loadFromPayload(remote.payload);
			saveLocal(remote.payload, remote.updated_at);
			remoteUpdatedAt = remote.updated_at;
			return { source: 'remote', offlineMsHint: 0 };
		}
		loadFromPayload(local.payload);
		remoteUpdatedAt = remote.updated_at;
		// push local if newer
		if (local.updatedAt > remote.updated_at) {
			schedulePush(0);
		}
		return { source: 'local', offlineMsHint: 0 };
	}

	if (remote) {
		loadFromPayload(remote.payload);
		saveLocal(remote.payload, remote.updated_at);
		remoteUpdatedAt = remote.updated_at;
		return { source: 'remote', offlineMsHint: 0 };
	}

	// local only
	loadFromPayload(local!.payload);
	remoteUpdatedAt = null;
	schedulePush(500);
	return { source: 'local', offlineMsHint: 0 };
}

export function schedulePush(delayMs = 800): void {
	if (pushTimer) clearTimeout(pushTimer);
	pushTimer = setTimeout(() => {
		void flushPush();
	}, delayMs);
}

export async function flushPush(): Promise<void> {
	if (!deviceId) deviceId = getOrCreateDeviceId();
	const payload = getSnapshot();
	const nowSec = Math.floor(Date.now() / 1000);
	saveLocal(payload, nowSec);

	const result = await pushSave(deviceId, payload, remoteUpdatedAt);
	if (!result) return;
	if (result.conflict) {
		// re-pull and take remote (LWW simple)
		const remote = await pullSave(deviceId);
		if (remote && remote.updated_at >= nowSec) {
			loadFromPayload(remote.payload);
			saveLocal(remote.payload, remote.updated_at);
			remoteUpdatedAt = remote.updated_at;
			return;
		}
		// force overwrite with null expected
		const forced = await pushSave(deviceId, getSnapshot(), null);
		if (forced) remoteUpdatedAt = forced.updated_at;
		return;
	}
	remoteUpdatedAt = result.updated_at;
	saveLocal(payload, result.updated_at);
}

export function manualSave(): void {
	const payload = getSnapshot();
	saveLocal(payload, Math.floor(Date.now() / 1000));
	schedulePush(0);
}

/**
 * Wipe run + meta, rewrite local save, force-push to cloud.
 * Unlike prestige, nothing is kept.
 */
export async function hardResetGame(): Promise<void> {
	if (pushTimer) {
		clearTimeout(pushTimer);
		pushTimer = null;
	}
	hardResetState();
	const payload = getSnapshot();
	const nowSec = Math.floor(Date.now() / 1000);
	clearLocal();
	saveLocal(payload, nowSec);

	if (!deviceId) deviceId = getOrCreateDeviceId();
	// force overwrite remote (ignore LWW conflict)
	const forced = await pushSave(deviceId, payload, null);
	if (forced) {
		remoteUpdatedAt = forced.updated_at;
		saveLocal(payload, forced.updated_at);
	} else {
		remoteUpdatedAt = null;
	}
}

export function attachAutoSync(): void {
	if (autoSyncAttached || typeof window === 'undefined') return;
	autoSyncAttached = true;

	const interval = setInterval(() => {
		manualSave();
	}, 30_000);

	const onHide = () => {
		manualSave();
	};
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'hidden') onHide();
	});
	window.addEventListener('pagehide', onHide);

	// keep interval ref from GC in dev — store on window
	(window as unknown as { __guaji2Sync?: ReturnType<typeof setInterval> }).__guaji2Sync =
		interval;
}
