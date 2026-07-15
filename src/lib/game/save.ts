const DEVICE_KEY = 'guaji2_device_id';
const LOCAL_SAVE_KEY = 'guaji2_save_v1';

export function getOrCreateDeviceId(): string {
	if (typeof localStorage === 'undefined') return crypto.randomUUID();
	let id = localStorage.getItem(DEVICE_KEY);
	if (!id) {
		id = crypto.randomUUID();
		localStorage.setItem(DEVICE_KEY, id);
	}
	return id;
}

export function loadLocal(): unknown | null {
	if (typeof localStorage === 'undefined') return null;
	try {
		const raw = localStorage.getItem(LOCAL_SAVE_KEY);
		if (!raw) return null;
		return JSON.parse(raw);
	} catch {
		return null;
	}
}

export function saveLocal(payload: unknown, updatedAt: number): void {
	if (typeof localStorage === 'undefined') return;
	try {
		localStorage.setItem(
			LOCAL_SAVE_KEY,
			JSON.stringify({ payload, updatedAt })
		);
	} catch {
		/* quota */
	}
}

export function readLocalMeta(): { payload: unknown; updatedAt: number } | null {
	const data = loadLocal();
	if (!data || typeof data !== 'object') return null;
	const d = data as { payload?: unknown; updatedAt?: number };
	if (d.payload === undefined || typeof d.updatedAt !== 'number') return null;
	return { payload: d.payload, updatedAt: d.updatedAt };
}

export function clearLocal(): void {
	if (typeof localStorage === 'undefined') return;
	try {
		localStorage.removeItem(LOCAL_SAVE_KEY);
	} catch {
		/* ignore */
	}
}
