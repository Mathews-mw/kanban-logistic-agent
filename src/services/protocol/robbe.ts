// CRC-8, montagem de frame STX…ETX+CRC, parsing e leitura dos campos (G/T/N/S/ID).

export type RobbeParsedPayload = {
	raw: string; // payload ASCII cru
	gross?: number;
	tare?: number;
	net?: number;
	unit?: 'kg' | 't';
	status?: string; // ex: "00" (estável), "01" (em movimento) — mock
	indicatorId?: string; // ex: 12A1B2C3
};

const STX = 0x02;
const ETX = 0x03;

export const ACK = 0x06;
export const NAK = 0x15;

function hex2(n: number) {
	return n.toString(16).toUpperCase().padStart(2, '0');
}

// CRC-8 poly 0x31, init 0x00 (x^8 + x^5 + x^4 + 1), sem reflect/xorout
export function crc8(data: Uint8Array, poly = 0x31, init = 0x00): number {
	let crc = init;

	for (const b of data) {
		crc ^= b;

		for (let i = 0; i < 8; i++) {
			crc = crc & 0x80 ? ((crc << 1) ^ poly) & 0xff : (crc << 1) & 0xff;
		}
	}

	return crc & 0xff;
}

export function buildFrame(payloadAscii: string): Buffer {
	const p = Buffer.from(payloadAscii, 'ascii');
	const crcAscii = Buffer.from(hex2(crc8(p)), 'ascii');

	return Buffer.concat([Buffer.from([STX]), p, crcAscii, Buffer.from([ETX])]);
}

// Ex.: "G=26340kg T=12480kg N=13860kg S=00 ID=12A1B2C3"
export function parsePayload(ascii: string): RobbeParsedPayload {
	const out: RobbeParsedPayload = { raw: ascii };
	const unitMatch = ascii.match(/G=\s*([0-9]+)(kg|t)/i);
	const tareMatch = ascii.match(/T=\s*([0-9]+)(kg|t)/i);
	const netMatch = ascii.match(/N=\s*([0-9]+)(kg|t)/i);
	const statusMatch = ascii.match(/S=\s*([0-9A-Fa-f]{2})/);
	const idMatch = ascii.match(/ID=\s*([0-9A-Fa-f]+)/);

	if (unitMatch) {
		out.gross = Number(unitMatch[1]);
		out.unit = unitMatch[2].toLowerCase() as 'kg' | 't';
	}

	if (tareMatch) {
		out.tare = Number(tareMatch[1]);
	}

	if (netMatch) {
		out.net = Number(netMatch[1]);
	}

	if (statusMatch) {
		out.status = statusMatch[1].toUpperCase();
	}

	if (idMatch) {
		out.indicatorId = idMatch[1].toUpperCase();
	}

	return out;
}

// tenta extrair um frame STX..ETX de um buffer acumulado
export function tryExtractFrame(buf: Buffer) {
	const start = buf.indexOf(STX);
	const end = buf.indexOf(ETX, start + 1);

	if (start >= 0 && end > start) {
		const body = buf.subarray(start + 1, end - 2); // sem os 2 ASCII do CRC
		const crcAscii = buf.subarray(end - 2, end).toString('ascii');
		const calc = hex2(crc8(body));
		const ok = crcAscii === calc;
		const payloadAscii = body.toString('ascii');
		const rest = buf.subarray(end + 1);

		return { ok, payloadAscii, crcAscii, calc, rest };
	}

	return null;
}
