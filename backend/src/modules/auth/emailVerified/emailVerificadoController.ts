import path from "node:path";
import type { NextFunction, Request, Response } from "express";
import { emailUserSchema } from "./emailVerificadoSchema.ts";
import type EmailVerifiedService from "./emailVerificadoService.ts";

const __dirname = path.resolve();

import { emailTokenSchema } from "./emailVerificadoSchema.ts";

type EmailVerifiedControllerDependencies = {
	emailVerifiedService: EmailVerifiedService;
};

class EmailVerifiedController {
	private readonly emailVerifiedService: EmailVerifiedService;
	constructor({ emailVerifiedService }: EmailVerifiedControllerDependencies) {
		this.emailVerifiedService = emailVerifiedService;

		this.emailVerifield = this.emailVerifield.bind(this);
		this.reenviarEmailVerificado = this.reenviarEmailVerificado.bind(this);
	}

	async emailVerifield(req: Request, res: Response, next: NextFunction) {
		const token = emailTokenSchema.parse(req.query);

		try {
			await this.emailVerifiedService.emailVerifield(token);

			// return res.status(200).json({message: 'Email verificado'})
			return res.sendFile(path.join(__dirname, "public/emailVerificado.html"));
		} catch (error) {
			next(error);
		}
	}

	async reenviarEmailVerificado(
		req: Request,
		res: Response,
		next: NextFunction,
	) {
		const { email } = emailUserSchema.parse(req.body);

		try {
			await this.emailVerifiedService.reenviarEmailVerificado(email);

			res.status(200).json({
				message:
					"Se existir uma conta e ela ainda não estiver verificada, um novo e-mail será enviado.",
			});
		} catch (error) {
			next(error);
		}
	}
}
export default EmailVerifiedController;
