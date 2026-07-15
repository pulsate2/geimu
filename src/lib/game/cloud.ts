import { getOrCreateDeviceId } from './save';

export async function registerDevice(): Promise<string> {
	const id = getOrCreateDeviceId();
	try {
		const res = await fetch('/api/register', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ id })
		});
		if (!res.ok) {
			// offline / first-run without D1 — keep local id
			return id;
		}
		const data = (await res.json()) as { id: string };
		return data.id || id;
	} catch {
		return id;
	}
}

export async function pullSave(
	id: string
): Promise<{ payload: unknown; updated_at: number } | null> {
	try {
		const res = await fetch(`/api/save?id=${encodeURIComponent(id)}`);
		if (res.status === 404) return null;
		if (!res.ok) return null;
		return (await res.json()) as { payload: unknown; updated_at: number };
	} catch {
		return null;
	}
}

export async function pushSave(
	id: string,
	payload: unknown,
	expectedUpdatedAt: number | null
): Promise<{ updated_at: number; conflict: boolean } | null> {
	try {
		const res = await fetch('/api/save', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ id, payload, expectedUpdatedAt })
		});
		if (res.status === 409) {
			const data = (await res.json()) as {
				updated_at: number;
				payload?: unknown;
				conflict: boolean;
			};
			return { updated_at: data.updated_at, conflict: true };
		}
		if (!res.ok) return null;
		return (await res.json()) as { updated_at: number; conflict: boolean };
	} catch {
		return null;
	}
}
