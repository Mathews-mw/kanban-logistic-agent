import { env } from '@/env';

export type AppConfig = {
	apiPort: number;
	verbose: boolean;
	dbPath: string;
	scaleHost: string;
	scalePort: number;
	cloudBaseUrl?: string; // e.g. https://api.mycloud.com or http://localhost:3000/api
	deviceToken?: string; // token to auth against cloud
	tenantId?: string; // optional x-tenant-id header
	cloudWeightReadingsPath?: string; // e.g. "/weight-readings" or "/agent/weight-readings"
	cloudAuthScheme?: 'Bearer' | 'X-Device-Token'; // how to send the token
};

export function loadConfig(): AppConfig {
	const cfg: AppConfig = {
		apiPort: env.PORT,
		verbose: env.VERBOSE,
		dbPath: env.DB_PATH,
		scaleHost: env.SCALE_HOST,
		scalePort: env.SCALE_PORT,
		cloudBaseUrl: env.CLOUD_BASE_URL,
		deviceToken: env.DEVICE_TOKEN,
		tenantId: env.TENANT_ID,
		cloudWeightReadingsPath: env.CLOUD_WEIGHT_READINGS_PATH || undefined,
		cloudAuthScheme: env.CLOUD_AUTH_SCHEME,
	};

	return cfg;
}
