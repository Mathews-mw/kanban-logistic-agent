import { request } from 'undici';

import { repo } from '@/database/repositories';

export function startSync(opts: {
	cloudBaseUrl?: string;
	deviceToken?: string;
	tenantId?: string;
	intervalMs?: number;
	cloudWeightReadingsPath?: string;
	cloudAuthScheme?: 'Bearer' | 'X-Device-Token';
}) {
	const { cloudBaseUrl, deviceToken, tenantId } = opts;
	const intervalMs = opts.intervalMs ?? 1500;
	const weightPath = opts.cloudWeightReadingsPath || '/weight-readings';
	const authScheme = opts.cloudAuthScheme || 'Bearer';

	if (!cloudBaseUrl || !deviceToken) {
		console.log('[sync] disabled (missing CLOUD_BASE_URL or DEVICE_TOKEN)');
		return setInterval(() => {}, 86400000);
	}

	let running = false;

	async function loop() {
		if (running) return;

		running = true;

		try {
			const row = await repo.pickOutbox();

			if (!row) return;

			const id = row.id;
			const payload = JSON.parse(row.payloadJson);
			const url = `${cloudBaseUrl}${weightPath}`;

			const headers: Record<string, string> = {
				'content-type': 'application/json',
				'Idempotency-Key': id,
			};

			if (tenantId) {
				headers['x-tenant-id'] = tenantId;
			}

			if (authScheme === 'Bearer') {
				headers['authorization'] = `Bearer ${deviceToken}`;
			} else {
				headers['x-device-token'] = deviceToken!;
			}

			const res = await request(url, { method: 'POST', headers, body: JSON.stringify(payload) });

			if (res.statusCode >= 200 && res.statusCode < 300) {
				await repo.markOutboxOk(id);
			} else {
				const body = await res.body.text();
				await repo.markOutboxErr(id, `HTTP ${res.statusCode} ${body}`);
			}
		} catch (e: any) {
			// Se quiser, loga e segue; o item continuará pendente para próxima tentativa
			console.error('[sync] error', e);
		} finally {
			running = false;
		}
	}

	return setInterval(() => {
		loop().catch(() => {});
	}, intervalMs);
}
