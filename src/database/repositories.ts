import { prisma } from './prisma';

export const repo = {
	async insertReading(r: {
		id: string;
		raw: string;
		gross?: number | null;
		tare?: number | null;
		net?: number | null;
		unit: string;
		status?: string | null;
		indicatorId?: string | null;
		readAt: string;
		source: string;
		ticketHint?: string | null;
	}) {
		await prisma.weightReading.create({
			data: {
				id: r.id,
				raw: r.raw,
				gross: r.gross ?? null,
				tare: r.tare ?? null,
				net: r.net ?? null,
				unit: r.unit,
				status: r.status ?? null,
				indicatorId: r.indicatorId ?? null,
				readAt: new Date(r.readAt),
				source: r.source,
				ticketHint: r.ticketHint ?? null,
			},
		});
	},

	async enqueueOutbox(id: string, type: string, payload: any) {
		await prisma.outbox.upsert({
			where: { id },
			update: {}, // idempotente, não recria
			create: {
				id,
				type,
				payloadJson: JSON.stringify(payload),
			},
		});
	},

	async pickOutbox() {
		// pega o mais antigo não enviado
		return prisma.outbox.findFirst({
			where: { sentAt: null },
			orderBy: { createdAt: 'asc' },
		});
	},

	async markOutboxOk(id: string) {
		await prisma.outbox.update({ where: { id }, data: { sentAt: new Date(), lastError: null } });
	},

	async markOutboxErr(id: string, err: string) {
		await prisma.outbox.update({
			where: { id },
			data: { attempts: { increment: 1 }, lastError: err },
		});
	},

	async countPending() {
		const c = await prisma.outbox.count({ where: { sentAt: null } });
		return c;
	},
};
