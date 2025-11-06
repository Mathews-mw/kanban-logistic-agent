import { env } from '@/env';
import { openDb } from './sqlite';

export const db = openDb(env.DB_PATH);
