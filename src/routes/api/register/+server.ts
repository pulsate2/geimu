import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, platform }) => {
	const db = platform?.env?.DB;
	if (!db) {
		// Local vite without D1: accept and echo
		try {
			const body = (await request.json()) as { id?: string };
			const id = body.id || crypto.randomUUID();
			return json({ id, offline: true });
		} catch {
			return json({ id: crypto.randomUUID(), offline: true });
		}
	}

	let id: string;
	try {
		const body = (await request.json()) as { id?: string };
		id = body.id && typeof body.id === 'string' ? body.id : crypto.randomUUID();
	} catch {
		id = crypto.randomUUID();
	}

	try {
		await db
			.prepare(
				`INSERT INTO devices (id, created_at, last_seen_at)
         VALUES (?, unixepoch(), unixepoch())
         ON CONFLICT(id) DO UPDATE SET last_seen_at = unixepoch()`
			)
			.bind(id)
			.run();
		return json({ id });
	} catch (e) {
		console.error('register failed', e);
		return json({ error: 'db write failed' }, { status: 500 });
	}
};
