import type Database from "../../../database/database.ts";

type EmailVerificado = {
	user_id: string;
	email: string;
	token_hash: string;
	expires_at: Date;
};

class EmailVerificadoRepository {
	private readonly pool: Database;
	constructor(pool: Database) {
		this.pool = pool;
	}

	async createEmailVerifiedTokens(
		user_id: string,
		tokenHash: string,
		expireAt: Date,
	): Promise<void> {
		await this.pool.query(
			`
			insert into email_verification_tokens (user_id, token_hash, expires_at) values ($1, $2, $3)
		`,
			[user_id, tokenHash, expireAt],
		);
	}

	async updateEmailVerifiedFalse(user_id: string): Promise<void> {
		await this.pool.query(
			`
            UPDATE users
            SET email_verified = false
            WHERE id = $1    
        `,
			[user_id],
		);
	}

	async searchUserByEmail(
		email: string,
	): Promise<
		{ id: string; email: string; email_verified: boolean } | undefined
	> {
		const { rows } = await this.pool.query<{
			id: string;
			email: string;
			email_verified: boolean;
		}>(
			`
					SELECT id,email,email_verified
					FROM users
					WHERE email=$1;
					`,
			[email],
		);

		return rows[0];
	}

	async deleteEmailVerificationtokensById(userId: string): Promise<void> {
		await this.pool.query(
			`
					DELETE
					FROM email_verification_tokens
					WHERE user_id=$1;
					`,
			[userId],
		);
	}

	async updateUserEmailVerificadoTransitionById(userId: string): Promise<void> {
		await this.pool.query(
			`
                UPDATE users
                SET email_verified = true
                WHERE id = $1
                AND email_verified = false    
            `,
			[userId],
		);
	}

	async deleteEmailVerificationtokensTransitionById(
		userId: string,
	): Promise<void> {
		await this.pool.query(
			`
                delete from email_verification_tokens where user_id = $1`,
			[userId],
		);
	}

	async searchEmailVerificationTokensByTokenHash(
		tokenHash: string,
	): Promise<EmailVerificado | undefined> {
		const { rows } = await this.pool.query<EmailVerificado>(
			`SELECT user_id, expires_at
         FROM email_verification_tokens
         WHERE token_hash = $1
         FOR UPDATE`,
			[tokenHash],
		);

		return rows[0];
	}
}

export default EmailVerificadoRepository;
