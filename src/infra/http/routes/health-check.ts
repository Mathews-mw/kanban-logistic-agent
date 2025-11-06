import { FastifyInstance } from 'fastify';

import { repo } from '@/database/repositories';
import { scale } from '@/services/scale-client/scale-service';

export async function healthCheckApi(app: FastifyInstance) {
	app.get('/health', async (_, reply) => {
		return reply.status(200).send({
			status: 'ACTIVE',
			message: 'The API is working perfectly!',
			version: process.env.npm_package_version,
		});
	});

	app.get('/check', async (_, reply) => {
		await scale.ensureConnected();

		const connected = scale.connected;
		const lastError = scale.lastError;
		const lastReading = scale.lastReading;

		const outboxSize = await repo.countPending();

		return reply.send({
			connected,
			lastError,
			lastReadingAt: lastReading ? new Date().toISOString() : null,
			outboxSize,
		});
	});
}
