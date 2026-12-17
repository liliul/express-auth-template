import { Resend } from "resend";
import { env } from "../../../configs/env.ts";
import type { logger } from "../../../logger/pino.ts";
import EmailVerifiedTemplate from "../templates/emailVerified.ts";

class MailResendEmailVerifiedService {
	private readonly logger: logger;
	private readonly resend: Resend;

	constructor(logger: logger) {
		this.logger = logger;
		this.resend = new Resend(env.RESEND_API_KEY || "");
	}

	async sendEmailVerified(email: string, rawToken: string): Promise<void> {
		const verifiedUrl: string = `${env.APP_URL}/auth/email-verified?token=${rawToken}`;

		try {
			const { data, error } = await this.resend.emails.send({
				from: env.MAIL_FROM,
				to: email,
				subject: "Confirmar e-mail",
				html: EmailVerifiedTemplate({ url: verifiedUrl }),
			});

			this.logger.info({
				event: "EMAIL_VERIFICATION",
				email,
				data,
				error,
			});
		} catch (error: unknown) {
			this.logger.error({
				event: "MAIL_SEND_ERROR",
				error: error instanceof Error ? error.message : String(error),
			});

			throw error;
		}
	}
}

export default MailResendEmailVerifiedService;
