import type { Request, Response } from "express";
import type EsqueciSenhaService from "./esqueciSenhaService.ts";
import { validarEmailSchema } from "./schemaZod.ts";

class EsqueciSenhaController {
	private readonly esqueciSenhaService: EsqueciSenhaService;

	constructor(esqueciSenhaService: EsqueciSenhaService) {
		this.esqueciSenhaService = esqueciSenhaService;

		this.forgotPassword = this.forgotPassword.bind(this);
	}

	async forgotPassword(req: Request, res: Response) {
		const { email } = validarEmailSchema.parse(req.body);

		await this.esqueciSenhaService.forgotPasswordService(email);

		return res.status(200).json({
			message: "Se o email existir, você receberá instruções.",
		});
	}
}

export default EsqueciSenhaController;
