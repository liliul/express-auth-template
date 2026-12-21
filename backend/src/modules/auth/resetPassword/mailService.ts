import { Resend } from "resend";
import { env } from "../../../configs/env.ts";
import type { logger } from "../../../logger/pino.ts";
import RedefinirSenhaTemplate from "../../mail/templates/redefinirSenha.ts";

class MailService {
	private readonly logger: logger;
	private readonly resend: Resend;

	constructor(logger: logger) {
		this.logger = logger;
		this.resend = new Resend(env.RESEND_API_KEY);
	}

	async sendResetEmail(email: string, rawToken: string) {
		const resetUrl: string = `${process.env.APP_URL}/auth/restaurar-senha?token=${rawToken}`;

		console.log(env.MAIL_FROM);

		try {
			const { error } = await this.resend.emails.send({
				from: env.MAIL_FROM,
				to: email,
				subject: "Redefinição de senha",
				html: RedefinirSenhaTemplate({ url: resetUrl }),
			});

			this.logger.info({
				event: "PASSWORD_RESET_EMAIL_SENT",
				email,
				error: error?.message,
			});
		} catch (err: unknown) {
			this.logger.error({
				event: "MAIL_SEND_ERROR",
				error: err instanceof Error ? err.message : String(err),
			});

			throw err;
		}
	}

	resetTemplate(resetUrl: string) {
		return `
      <div style="font-family: Arial; max-width: 600px;">
        <h2>Redefinição de senha</h2>
        <p>Você solicitou redefinição de senha.</p>
        <p>Clique no botão abaixo:</p>
        <a href="${resetUrl}" 
           style="background: #000; color: #fff; padding: 10px 15px; text-decoration: none;">
           Redefinir senha
        </a>
        <p>Esse link expira em 15 minutos.</p>
      </div>
    `;
	}
}

export default MailService;
