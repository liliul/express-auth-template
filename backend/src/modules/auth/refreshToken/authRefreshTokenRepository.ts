import type Database from "../../../database/database.ts";
import type { IHashTokenService } from "../../../utils/hashTokenService.ts";

type uuidToken = string;

type AuthRefreshTokenType = {
	id: uuidToken;
	userId: uuidToken;
	token: uuidToken;
	expiresAt: Date;
	createdAt: Date;
};

export type createRefreshToken = Pick<
	AuthRefreshTokenType,
	"userId" | "token" | "expiresAt"
>;

class AuthRefreshTokenRepository {
	private readonly pool: Database;
	private readonly hashTokenService: IHashTokenService;

	constructor(pool: Database, hashTokenService: IHashTokenService) {
		this.pool = pool;
		this.hashTokenService = hashTokenService;
	}

	async create({
		userId,
		token,
		expiresAt,
	}: createRefreshToken): Promise<void> {
		const hashToken = this.hashTokenService.hashRefreshToken(token);

		await this.pool.query(
			`
      INSERT INTO refresh_tokens (user_id, token, expires_at)
      VALUES ($1, $2, $3)
    `,
			[userId, hashToken, expiresAt],
		);
	}

	async findByToken(token: string): Promise<AuthRefreshTokenType | undefined> {
		const hashToken = this.hashTokenService.hashRefreshToken(token);

		const { rows } = await this.pool.query<AuthRefreshTokenType>(
			`
      SELECT id, user_id AS "userId", token, expires_at AS "expiresAt", created_at AS "createdAt" FROM refresh_tokens
      WHERE token = $1 AND expires_at > NOW()
      LIMIT 1
    `,
			[hashToken],
		);

		return rows[0];
	}

	async deleteById(id: string): Promise<void> {
		await this.pool.query(`DELETE FROM refresh_tokens WHERE id = $1`, [id]);
	}

	async deleteByToken(token: string): Promise<void> {
		const hashToken = this.hashTokenService.hashRefreshToken(token);

		await this.pool.query(`DELETE FROM refresh_tokens WHERE token = $1`, [
			hashToken,
		]);
	}

	async deleteByUserId(userId: string): Promise<void> {
		await this.pool.query(`DELETE FROM refresh_tokens WHERE user_id = $1`, [
			userId,
		]);
	}
}

export default AuthRefreshTokenRepository;
