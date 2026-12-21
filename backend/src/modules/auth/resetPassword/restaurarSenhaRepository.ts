import type { DB } from "../../../database/postgres.ts";

export type CreateType = {
	id: string;
	userId: string;
	tokenHash: string;
	expiresAt?: Date;
};

class RestaurarSenhaRepository {
	private readonly pool: DB;

	constructor(pool: DB) {
		this.pool = pool;
	}

	async create({
		userId,
		tokenHash,
	}: Pick<CreateType, "userId" | "tokenHash">): Promise<
		Pick<CreateType, "id">
	> {
		const query = `
      INSERT INTO password_resets (user_id, token_hash, expires_at)
      VALUES ($1, $2, NOW() + INTERVAL '15 minutes')
      RETURNING id
    `;

		const { rows } = await this.pool.query<Pick<CreateType, "id">>(query, [
			userId,
			tokenHash,
		]);

		return rows[0];
	}

	async findValidByUser(userId: string) {
		const query = `
    SELECT *
    FROM password_resets
    WHERE user_id = $1
      AND used = false
      AND expires_at > NOW()
    ORDER BY created_at DESC
  `;

		const { rows } = await this.pool.query(query, [userId]);

		return rows;
	}

	async invalidateAll(userId: string, clients: DB) {
		const query = `
    UPDATE password_resets
    SET used = true
    WHERE user_id = $1
      AND used = false
  `;

		await clients.query(query, [userId]);
	}

	async findValidByTokenHash(tokenHash: string, clients: DB) {
		const query = `
    SELECT *
	FROM password_resets
	WHERE token_hash = $1
	AND used = false
	AND expires_at > NOW()
	LIMIT 1
  `;

		const { rows } = await clients.query(query, [tokenHash]);

		console.log("RAW RESULT:", rows);

		return rows[0];
	}

	async findValidByToken(tokenHash: string) {
		const query = `
    SELECT *
    FROM password_resets
    WHERE token_hash = $1
      AND used = false
      AND expires_at > NOW()
    LIMIT 1
  `;

		const { rows } = await this.pool.query(query, [tokenHash]);

		return rows[0];
	}
}

export default RestaurarSenhaRepository;
