// cliente TCP com timeouts para ACK e frame.

import net from 'node:net';
import { ACK, NAK, buildFrame, tryExtractFrame } from '../protocol/robbe';

export type TcpOptions = {
	host: string;
	port: number;
	ackTimeoutMs?: number; // padrão 3000
	frameTimeoutMs?: number; // padrão 6000
	verbose?: boolean;
};

export class TcpScaleConnection {
	private sock: net.Socket | null = null;
	private rx: Buffer = Buffer.alloc(0);
	private opts: Required<TcpOptions>;

	constructor(opts: TcpOptions) {
		this.opts = {
			ackTimeoutMs: 3000,
			frameTimeoutMs: 6000,
			verbose: false,
			...opts,
		} as Required<TcpOptions>;
	}

	async connect(): Promise<void> {
		if (this.sock && !this.sock.destroyed) {
			return;
		}

		await new Promise<void>((resolve, reject) => {
			const s = net.connect(this.opts.port, this.opts.host, () => resolve());

			s.on('data', (chunk) => {
				this.rx = Buffer.concat([this.rx, chunk]);

				if (this.opts.verbose) {
					console.log('[tcp rx]', chunk.toString('hex'));
				}
			});

			s.on('error', (e) => reject(e));

			s.on('close', () => {
				this.sock = null;
				this.rx = Buffer.alloc(0);
			});

			this.sock = s;
		});
	}

	close() {
		this.sock?.end();
		this.sock?.destroy();
		this.sock = null;
	}

	private ensure() {
		if (!this.sock || this.sock.destroyed) {
			throw new Error('Not connected');
		}
	}

	async sendCommandAndWaitAck(cmdAscii: string): Promise<void> {
		this.ensure();

		const frame = buildFrame(cmdAscii);

		if (this.opts.verbose) {
			console.log('[tcp tx]', frame.toString('hex'));
		}

		this.sock!.write(frame);

		const started = Date.now();

		while (Date.now() - started < this.opts.ackTimeoutMs) {
			// ACK/NAK são bytes “soltos” (0x06 / 0x15), não frames
			const ackIdx = this.rx.indexOf(ACK);

			if (ackIdx >= 0) {
				// consome tudo até o ACK
				this.rx = this.rx.subarray(ackIdx + 1);
				return;
			}

			const nakIdx = this.rx.indexOf(NAK);

			if (nakIdx >= 0) {
				this.rx = this.rx.subarray(nakIdx + 1);
				throw new Error('NAK received');
			}

			await new Promise((r) => setTimeout(r, 20));
		}

		throw new Error('ACK timeout');
	}

	async waitFrame(): Promise<string> {
		const started = Date.now();

		while (Date.now() - started < this.opts.frameTimeoutMs) {
			const fr = tryExtractFrame(this.rx);

			if (fr) {
				this.rx = fr.rest;

				if (!fr.ok) {
					throw new Error(`Frame CRC mismatch (got ${fr.crcAscii}, calc ${fr.calc})`);
				}

				return fr.payloadAscii;
			}

			await new Promise((r) => setTimeout(r, 20));
		}

		throw new Error('Frame timeout');
	}
}
