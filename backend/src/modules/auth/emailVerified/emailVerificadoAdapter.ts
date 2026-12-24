import crypto from "node:crypto";
import type Database from "../../../database/database.ts";
import logger from "../../../logger/pino.ts";
import MailResendEmailVerifiedService from "../../mail/services/MailResendEmailVerfifiedService.ts";
import EmailVerificadoRepository from "./emailVerificadoRepository.ts";
import { emailUserSchema, userIdSchema } from "./emailVerificadoSchema.ts";

class EmailVerificadoAdapter {
	private readonly pool: Database;
	private readonly mailResendEmailVerifiedService: MailResendEmailVerifiedService;
	private readonly emailVerificadoRepository: EmailVerificadoRepository;

	constructor(pool: Database) {
		this.pool = pool;

		this.mailResendEmailVerifiedService = new MailResendEmailVerifiedService(
			logger,
		);

		this.emailVerificadoRepository = new EmailVerificadoRepository(this.pool);
	}

	async verificandoEmailUser(
		userId: string,
		email: string,
	): Promise<{ message: string }> {
		const user_id = userIdSchema.parse(userId);

		const email_verified = emailUserSchema.parse({ email });

		const token = crypto.randomBytes(32).toString("hex");

		const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

		const expireAt = new Date(Date.now() + 15 * 60 * 1000);

		await this.emailVerificadoRepository.createEmailVerifiedTokens(
			user_id,
			tokenHash,
			expireAt,
		);

		await this.emailVerificadoRepository.updateEmailVerifiedFalse(user_id);

		await this.mailResendEmailVerifiedService.sendEmailVerified(
			email_verified.email,
			token,
		);

		return {
			message: "Se o email existir, você receberá instruções.",
		};
	}
}

export default EmailVerificadoAdapter;
