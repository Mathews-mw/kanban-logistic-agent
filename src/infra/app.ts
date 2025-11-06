import 'reflect-metadata';
import '@/shared/di/containers/index';

import fastify from 'fastify';
import fastifyCors from '@fastify/cors';

import { env } from '@/env';
import { routes } from './http/routes';
import { errorHandler } from './error-handler';
import { startSync } from '@/sync/worker';

if (env.VERBOSE) {
	console.log({
		SCALE_HOST: env.SCALE_HOST,
		SCALE_PORT: env.SCALE_PORT,
		'API HOST': env.HOST,
		'API PORT': env.PORT,
		'DB PATH': env.DB_PATH,
		CLOUD_BASE_URL: env.CLOUD_BASE_URL,
		TENANT_ID: env.TENANT_ID,
		DEVICE_TOKEN: env.DEVICE_TOKEN,
	});
}

// start sync
const syncTimer = startSync({
	cloudBaseUrl: env.CLOUD_BASE_URL,
	deviceToken: env.DEVICE_TOKEN,
	tenantId: env.TENANT_ID,
	intervalMs: 1500,
	cloudAuthScheme: env.CLOUD_AUTH_SCHEME,
	cloudWeightReadingsPath: env.CLOUD_WEIGHT_READINGS_PATH,
});

export const app = fastify();

app.setErrorHandler(errorHandler);

app.register(fastifyCors, {
	origin: ['*'],
	credentials: true,
	methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'],
});

app.register(routes, { prefix: '/api' });
