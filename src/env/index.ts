import process from 'node:process';

import z from 'zod';

process.loadEnvFile('.env');

export const envSchema = z.object({
	NODE_ENV: z.enum(['dev', 'test', 'production']).default('dev'),
	PORT: z.coerce.number().default(7080),
	HOST: z.string(),
	VERBOSE: z.coerce.number().transform((value) => value === 1),
	DB_PATH: z.string(),
	DATABASE_URL: z.string(),
	SCALE_HOST: z.string(),
	SCALE_PORT: z.coerce.number().default(4001),
	CLOUD_BASE_URL: z.string(),
	CLOUD_WEIGHT_READINGS_PATH: z.string(),
	CLOUD_AUTH_SCHEME: z.union([z.literal('Bearer'), z.literal('X-Device-Token')]),
	DEVICE_TOKEN: z.string(),
	TENANT_ID: z.string(),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
	console.warn('❌ Invalid environment variables:', z.treeifyError(_env.error));

	throw new Error('Invalid environment variables');
}

export const env = _env.data;
