import type { DB } from "../../database/postgres.ts";

class HealthRepository {
	private readonly pool: DB;

	constructor(pool: DB) {
		this.pool = pool;
	}
	async checkDatabase(): Promise<"online" | "offline"> {
		const result = await this.pool.query("SELECT 1");
		return result.rowCount === 1 ? "online" : "offline";
	}
}

export default HealthRepository;
