import { FastifyInstance } from 'fastify';

import { autoTareController } from '../controllers/auto-tare';
import { zeroController } from '../controllers/zero-controller';
import { validatedReadingController } from '../controllers/validated-reading-controller';

export async function scaleRoutes(app: FastifyInstance) {
	// Validated reading (W)
	app.post('/read/validated', validatedReadingController);

	// Zero (Z)
	app.post('/cmd/zero', zeroController);

	// Auto-Tare (T)
	app.post('/cmd/tare', autoTareController);
}
