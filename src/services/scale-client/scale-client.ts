// controller simples com sendZ(), sendT(), readValidatedWeight()

import { TcpScaleConnection } from '../transport/tcp';
import { parsePayload, type RobbeParsedPayload } from '../protocol/robbe';

export type ScaleClientOptions = {
	host: string;
	port: number;
	verbose?: boolean;
	ackTimeoutMs?: number;
	frameTimeoutMs?: number;
};

export class ScaleClient {
	private tcp: TcpScaleConnection;
	private _lastReading: null | ({ id: string } & Awaited<ReturnType<ScaleClient['readValidatedWeight']>>) = null;
	private _lastError: string | null = null;
	private _connected = false;

	constructor(opts: ScaleClientOptions) {
		this.tcp = new TcpScaleConnection({
			host: opts.host,
			port: opts.port,
			verbose: opts.verbose,
			ackTimeoutMs: opts.ackTimeoutMs,
			frameTimeoutMs: opts.frameTimeoutMs,
		});
	}

	get connected() {
		return this._connected;
	}

	get lastError() {
		return this._lastError;
	}

	set lastError(e: string | null) {
		this._lastError = e;
	}

	get lastReading() {
		return this._lastReading;
	}

	set lastReading(reading: null | ({ id: string } & Awaited<ReturnType<ScaleClient['readValidatedWeight']>>)) {
		this._lastReading = reading;
	}

	isConnected(connected: boolean) {
		this._connected = connected;
	}

	async connect() {
		await this.tcp.connect();
	}

	close() {
		this.tcp.close();
	}

	async ensureConnected() {
		try {
			await this.connect();

			this.isConnected(true);
		} catch (e: any) {
			this.isConnected(false);
			this.lastError = e?.message || String(e);
			throw e;
		}
	}

	// Z (zero): apenas confirma ACK. Se o mock estiver com --emitOnZT, você pode ler frame depois (opcional).
	async sendZero(): Promise<void> {
		await this.tcp.sendCommandAndWaitAck('Z');
	}

	// T (auto-tare): idem ao Z.
	async sendAutoTare(): Promise<void> {
		await this.tcp.sendCommandAndWaitAck('T');
	}

	// W (validated): espera ACK e depois um frame estável com o peso
	async readValidatedWeight(): Promise<RobbeParsedPayload> {
		await this.tcp.sendCommandAndWaitAck('W');

		const payloadAscii = await this.tcp.waitFrame();

		return parsePayload(payloadAscii);
	}
}
