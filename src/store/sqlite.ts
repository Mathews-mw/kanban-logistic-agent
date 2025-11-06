import Database from 'better-sqlite3';
import { createHash } from 'node:crypto';

export type DB = ReturnType<typeof openDb>;

function nowIso() {
	return new Date().toISOString();
}

export function hashId(input: string) {
	return createHash('sha256').update(input).digest('hex').slice(0, 24);
}

export function openDb(path: string) {
	const db = new Database(path);

	try {
		db.pragma('journal_mode = WAL');
		db.pragma('synchronous = NORMAL');
	} catch (error) {
		throw new Error(`Error trying to open the connection with sqlite - ${error}`);
	}

	db.exec(/*sql*/ `
    CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
    );

    CREATE TABLE IF NOT EXISTS weight_readings (
    id TEXT PRIMARY KEY,
    raw TEXT NOT NULL,
    gross REAL,
    tare REAL,
    net REAL,
    unit TEXT,
    status TEXT,
    indicator_id TEXT,
    read_at TEXT NOT NULL,
    source TEXT NOT NULL,
    ticket_hint TEXT
    );

    CREATE TABLE IF NOT EXISTS outbox (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    sent_at TEXT,
    attempts INTEGER NOT NULL DEFAULT 0,
    last_error TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_outbox_pending ON outbox(sent_at);
  `);

	const stmtInsertReading = db.prepare(/*sql*/ `
    INSERT OR IGNORE INTO weight_readings
    (id, raw, gross, tare, net, unit, status, indicator_id, read_at, source, ticket_hint)
    VALUES (@id, @raw, @gross, @tare, @net, @unit, @status, @indicator_id, @read_at, @source, @ticket_hint)
  `);

	const stmtInsertOutbox = db.prepare(/*sql*/ `
    INSERT OR IGNORE INTO outbox
    (id, type, payload_json, created_at, attempts)
    VALUES (@id, @type, @payload_json, @created_at, 0)
  `);

	const stmtPickOutbox = db.prepare(/*sql*/ `
    SELECT id, type, payload_json, attempts FROM outbox WHERE sent_at IS NULL ORDER BY created_at LIMIT 1
  `);

	const stmtMarkOutboxOk = db.prepare(/*sql*/ `
    UPDATE outbox SET sent_at = @sent_at, last_error = NULL WHERE id = @id
  `);

	const stmtMarkOutboxErr = db.prepare(/*sql*/ `
    UPDATE outbox SET attempts = attempts + 1, last_error = @last_error WHERE id = @id
  `);

	const stmtCountPending = db.prepare(/*sql*/ `
    SELECT COUNT(1) AS c FROM outbox WHERE sent_at IS NULL
  `);

	return {
		raw: db,
		insertReading: (record: any) => stmtInsertReading.run(record),
		enqueueOutbox: (id: string, type: string, payload: any) =>
			stmtInsertOutbox.run({ id, type, payload_json: JSON.stringify(payload), created_at: nowIso() }),
		pickOutbox: () =>
			stmtPickOutbox.get() as { id: string; type: string; payload_json: string; attempts: number } | undefined,
		markOutboxOk: (id: string) => stmtMarkOutboxOk.run({ id, sent_at: nowIso() }),
		markOutboxErr: (id: string, err: string) => stmtMarkOutboxErr.run({ id, last_error: err }),
		countPending: () => (stmtCountPending.get() as any).c as number,
	};
}
