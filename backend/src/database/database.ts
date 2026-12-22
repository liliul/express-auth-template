import { AsyncLocalStorage } from "node:async_hooks";
import type { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";

class Database {
	private readonly pool: Pool;

	private readonly context = new AsyncLocalStorage<PoolClient>();

	constructor(pool: Pool) {
		this.pool = pool;
	}

	async query<R extends QueryResultRow = QueryResultRow>(
		sql: string,
		values?: unknown[],
	): Promise<QueryResult<R>> {
		const client = this.context.getStore();

		if (client) {
			return client.query<R>(sql, values);
		}

		return this.pool.query<R>(sql, values);
	}

	async transaction<T>(callback: () => Promise<T>): Promise<T> {
		if (this.context.getStore()) {
			return callback();
		}

		const client = await this.pool.connect();

		try {
			await client.query("BEGIN");

			const result = await this.context.run(client, async () => {
				const result = await callback();

				await client.query("COMMIT");

				return result;
			});

			return result;
		} catch (error) {
			try {
				await client.query("ROLLBACK");
			} catch (rollbackError) {
				console.error("Falha no rollback:", rollbackError);
			}

			throw error;
		} finally {
			client.release();
		}
	}
}

export default Database;
