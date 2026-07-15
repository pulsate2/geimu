import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

type SaveRow = { payload: string; updated_at: number };

export const GET: RequestHandler = async ({ url, platform }) => {
	const id = url.searchParams.get('id');
	if (!id) return json({ error: 'missing id' }, { status: 400 });

	const db = platform?.env?.DB;
	if (!db) {
		return json({ error: 'no save' }, { status: 404 });
	}

	try {
		const row = await db
			.prepare(`SELECT payload, updated_at FROM saves WHERE device_id = ?`)
			.bind(id)
			.first<SaveRow>();
		if (!row) return json({ error: 'no save' }, { status: 404 });
		let payload: unknown;
		try {
			payload = JSON.parse(row.payload);
		} catch {
			payload = null;
		}
		// touch last_seen
		await db
			.prepare(`UPDATE devices SET last_seen_at = unixepoch() WHERE id = ?`)
			.bind(id)
			.run();
		return json({ payload, updated_at: row.updated_at });
	} catch (e) {
		console.error('get save failed', e);
		return json({ error: 'db read failed' }, { status: 500 });
	}
};

export const POST: RequestHandler = async ({ request, platform }) => {
	const db = platform?.env?.DB;
	let body: { id?: string; payload?: unknown; expectedUpdatedAt?: number | null };
	try {
		body = await request.json();
	} catch {
		return json({ error: 'bad json' }, { status: 400 });
	}

	const id = body.id;
	if (!id || typeof id !== 'string') return json({ error: 'missing id' }, { status: 400 });
	if (body.payload === undefined) return json({ error: 'missing payload' }, { status: 400 });

	if (!db) {
		// Dev without D1 — pretend success
		const updated_at = Math.floor(Date.now() / 1000);
		return json({ updated_at, conflict: false, offline: true });
	}

	const payloadStr = JSON.stringify(body.payload);
	if (payloadStr.length > 512_000) {
		return json({ error: 'payload too large' }, { status: 413 });
	}

	const now = Math.floor(Date.now() / 1000);
	const expected =
		typeof body.expectedUpdatedAt === 'number' ? body.expectedUpdatedAt : null;

	try {
		// ensure device exists
		await db
			.prepare(
				`INSERT INTO devices (id, created_at, last_seen_at)
         VALUES (?, unixepoch(), unixepoch())
         ON CONFLICT(id) DO UPDATE SET last_seen_at = unixepoch()`
			)
			.bind(id)
			.run();

		const existing = await db
			.prepare(`SELECT payload, updated_at FROM saves WHERE device_id = ?`)
			.bind(id)
			.first<SaveRow>();

		if (existing && expected !== null && existing.updated_at !== expected) {
			let remotePayload: unknown = null;
			try {
				remotePayload = JSON.parse(existing.payload);
			} catch {
				/* */
			}
			return json(
				{
					conflict: true,
					updated_at: existing.updated_at,
					payload: remotePayload
				},
				{ status: 409 }
			);
		}

		await db
			.prepare(
				`INSERT INTO saves (device_id, payload, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(device_id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`
			)
			.bind(id, payloadStr, now)
			.run();

		return json({ updated_at: now, conflict: false });
	} catch (e) {
		console.error('save failed', e);
		return json({ error: 'db write failed' }, { status: 500 });
	}
};
