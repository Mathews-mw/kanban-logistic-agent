import { env } from '@/env';
import { app } from './app';

try {
	await app.listen({
		host: env.HOST,
		port: env.PORT,
	});

	console.log(
		`🚀 Agent is running. Listening on port ${env.PORT}. Current API Version: ${process.env.npm_package_version}`
	);
} catch (error) {
	console.error('Failed to start agent API:', error);
	process.exit(1);
}

// graceful shutdown
process.on('SIGINT', async () => {
	try {
		await app.close();
	} finally {
		process.exit(0);
	}
});

process.on('SIGTERM', async () => {
	try {
		await app.close();
	} finally {
		process.exit(0);
	}
});
