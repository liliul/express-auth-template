import crypto from "crypto";
import type { Pool } from "pg";
import { AppError } from "../../../errors/appErrors/index.ts";
import type MailResendEmailVerifiedService from "../../mail/services/MailResendEmailVerfifiedService.ts";
import type EmailVerificadoRepository from "./emailVerificadoRepository.ts";
import { emailUserSchema, userIdSchema } from "./emailVerificadoSchema.ts";

export type EmailVerifiedServiceDependencies = {
	mailResendEmailVerifiedService: MailResendEmailVerifiedService;
	emailVerificadoRepository: EmailVerificadoRepository;
};
class EmailVerifiedService {
	private readonly mailResendEmailVerifiedService: MailResendEmailVerifiedService;
	private readonly emailVerificadoRepository: EmailVerificadoRepository;
	private readonly pool: Pool;

	constructor(
		{
			mailResendEmailVerifiedService,
			emailVerificadoRepository,
		}: EmailVerifiedServiceDependencies,
		pool: Pool,
	) {
		this.mailResendEmailVerifiedService = mailResendEmailVerifiedService;
		this.emailVerificadoRepository = emailVerificadoRepository;
		this.pool = pool;
	}

	async emailVerifield(token: string): Promise<void> {
		if (!token || typeof token !== "string") {
			throw new AppError("Token é obrigatorio.", 400);
		}

		if (!/^[a-f0-9]{64}$/i.test(token)) {
			throw new AppError("Token inválido.", 400);
		}

		const clients = await this.pool.connect();

		try {
			await clients.query(`BEGIN`);

			const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
			const verification =
				await this.emailVerificadoRepository.searchEmailVerificationTokensByTokenHash(
					clients,
					tokenHash,
				);

			if (!verification) {
				throw new AppError("Token Invalido.");
			}

			if (verification.expires_at < new Date()) {
				throw new AppError("Token expirado", 400);
			}

			await this.emailVerificadoRepository.updateUserEmailVerificadoTransitionById(
				clients,
				verification.user_id,
			);

			await this.emailVerificadoRepository.deleteEmailVerificationtokensTransitionById(
				clients,
				verification.user_id,
			);

			await clients.query("COMMIT");
		} catch (error) {
			await clients.query("ROLLBACK");
			throw error;
		} finally {
			clients.release();
		}
	}

	async reenviarEmailVerificado(email: string): Promise<void> {
		const user = await this.emailVerificadoRepository.searchUserByEmail(email);

		if (!user) {
			throw new AppError(
				"Se existir uma conta e ela ainda não estiver verificada, um novo e-mail será enviado.",
				200,
			);
		}

		if (user.email_verified) {
			throw new AppError("Se necessário, enviaremos um novo e-mail.", 200);
		}

		await this.emailVerificadoRepository.deleteEmailVerificationtokensById(
			user.id,
		);

		const token = crypto.randomBytes(32).toString("hex");

		const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

		const expireAt = new Date(Date.now() + 15 * 60 * 1000);

		await this.emailVerificadoRepository.createEmailVerifiedTokens(
			user.id,
			tokenHash,
			expireAt,
		);

		await this.mailResendEmailVerifiedService.sendEmailVerified(
			user.email,
			token,
		);
	}

	async verificationEmail(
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

export default EmailVerifiedService;
