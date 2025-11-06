import z from 'zod';
import { FastifyReply, FastifyRequest } from 'fastify';

import { hashId } from '@/store/sqlite';
import { scale } from '@/services/scale-client/scale-service';
import { repo } from '@/database/repositories';

const bodySchema = z.object({
	ticketHint: z.string().optional(),
});

export async function validatedReadingController(request: FastifyRequest, reply: FastifyReply) {
	try {
		const { ticketHint } = bodySchema.parse(request.body);

		await scale.ensureConnected();

		const reading = await scale.readValidatedWeight();

		// regra simples: se status indica instável, trate como erro
		if (reading.status && reading.status !== '00') {
			throw new Error('Unstable weight (motion)');
		}

		const ts = Date.now();
		const rounded = Math.floor(ts / 1000) * 1000;
		const id = `wr_${hashId(`${reading.indicatorId || 'XX'}_${reading.gross || '0'}_${rounded}`)}`;

		const record = {
			id,
			raw: reading.raw,
			gross: reading.gross ?? null,
			tare: reading.tare ?? null,
			net: reading.net ?? null,
			unit: (reading.unit || 'kg').toUpperCase(),
			status: reading.status ?? null,
			indicatorId: reading.indicatorId ?? null,
			readAt: new Date(ts).toISOString(),
			source: 'validated',
			ticketHint: ticketHint ?? null,
		} as const;

		await repo.insertReading(record);

		await repo.enqueueOutbox(record.id, 'weight_reading', {
			id: record.id,
			raw: record.raw,
			gross: record.gross,
			tare: record.tare,
			net: record.net,
			unit: record.unit,
			status: record.status,
			indicatorId: record.indicatorId,
			readAt: record.readAt,
			source: record.source,
			ticketHint: record.ticketHint,
		});

		scale.lastReading = {
			id,
			raw: record.raw,
			gross: record.gross ?? undefined,
			indicatorId: record.indicatorId ?? undefined,
			net: record.net ?? undefined,
			status: record.status ?? undefined,
			tare: record.tare ?? undefined,
			unit: record.unit ? (record.unit as 'kg' | 't') : undefined,
		};

		return reply.send({
			reading: {
				id: record.id,
				raw: record.raw,
				gross: record.gross,
				tare: record.tare,
				net: record.net,
				unit: record.unit,
				status: record.status,
				indicatorId: record.indicatorId,
				readAt: record.readAt,
				source: record.source,
				ticketHint: record.ticketHint,
			},
			queued: true,
		});
	} catch (error: any) {
		console.log('error: ', error);
		const lastError = error?.message || String(error);

		scale.lastError = lastError;

		return reply.code(502).send({ error: 'SCALE_COMM_ERROR', message: lastError });
	}
}
