import type { DB } from "../../database/postgres.ts";

export type AuditoriaAuth = {
	userId?: string;
	email?: string;
	action: string;
	ip?: string;
	userAgent?: string;
	metadata?: Record<string, unknown>;
};

class AuditoriaRepository {
	private readonly pool: DB;

	constructor(pool: DB) {
		this.pool = pool;
	}

	async criandoAuditoriaAuth({
		userId,
		email,
		action,
		ip,
		userAgent,
		metadata,
	}: AuditoriaAuth): Promise<void> {
		await this.pool.query<AuditoriaAuth>(
			`
      INSERT INTO auth_audit_logs (
        user_id,
        email,
        action,
        ip,
        user_agent,
		metadata
      ) VALUES ($1, $2, $3, $4, $5, $6)
      `,
			[
				userId || null,
				email || null,
				action,
				ip,
				userAgent,
				metadata ? JSON.stringify(metadata) : null,
			],
		);
	}
}

export default AuditoriaRepository;
