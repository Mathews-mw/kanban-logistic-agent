import { env } from '@/env';
import { ScaleClient } from './scale-client';

export const scale = new ScaleClient({ host: env.SCALE_HOST, port: env.SCALE_PORT, verbose: env.VERBOSE });
