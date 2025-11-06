import { FastifyInstance } from 'fastify';

import { scaleRoutes } from './scale-routes';
import { healthCheckApi } from './health-check';

export async function routes(app: FastifyInstance) {
	app.register(healthCheckApi, { prefix: '/' });

	app.register(scaleRoutes, { prefix: '/scale' });
}
