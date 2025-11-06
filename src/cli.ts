import { ScaleClient } from './services/scale-client/scale-client';

function arg(name: string, def?: string) {
	const i = process.argv.indexOf(`--${name}`);

	if (i >= 0 && i + 1 < process.argv.length && !process.argv[i + 1].startsWith('--')) {
		return process.argv[i + 1];
	}

	return def;
}

const host = arg('host', '127.0.0.1')!;
const port = Number(arg('port', '4001'));
const cmd = arg('cmd', 'W')!.toUpperCase(); // W | Z | T
const verbose = process.argv.includes('--verbose');

void (async () => {
	const scale = new ScaleClient({ host, port, verbose });

	try {
		await scale.connect();

		if (cmd === 'Z') {
			await scale.sendZero();
			console.log('ACK(Z) ok');
			// se quiser tentar pegar um frame após Z (quando mock com --emitOnZT), descomente:
			// const p = await (scale as any).tcp.waitFrame().catch(()=>null);
			// if (p) console.log("Frame after Z:", p);
		} else if (cmd === 'T') {
			await scale.sendAutoTare();
			console.log('ACK(T) ok');
			// idem acima para esperar frame opcional
		} else if (cmd === 'W') {
			const reading = await scale.readValidatedWeight();
			console.log('Validated reading:', reading);
		} else {
			console.error('Unknown --cmd. Use W, Z or T.');
		}
	} catch (e: any) {
		console.error('Error:', e?.message || e);
	} finally {
		scale.close();
	}
})();
