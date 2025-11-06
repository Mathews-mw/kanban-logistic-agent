import { FastifyReply, FastifyRequest } from 'fastify';

import { scale } from '@/services/scale-client/scale-service';

export async function autoTareController(request: FastifyRequest, reply: FastifyReply) {
	try {
		await scale.ensureConnected();

		await scale.sendAutoTare();

		return reply.send({ ok: true, ack: true });
	} catch (error: any) {
		const lastError = error?.message || String(error);

		scale.lastError = lastError;

		return reply.code(502).send({ error: 'SCALE_COMM_ERROR', message: lastError });
	}
}
