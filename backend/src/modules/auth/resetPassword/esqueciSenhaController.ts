import EsqueciSenhaService from "./esqueciSenhaService.ts";
import { validarEmailSchema } from "./schemaZod.ts";

class EsqueciSenhaController {
	constructor(pool) {
		this.pool = pool;

		this.esqueciSenhaService = new EsqueciSenhaService(this.pool);

		this.forgotPassword = this.forgotPassword.bind(this);
	}

	async forgotPassword(req, res) {
		const { email } = validarEmailSchema.parse(req.body);

		await this.esqueciSenhaService.forgotPasswordService(email);

		return res.status(200).json({
			message: "Se o email existir, você receberá instruções.",
		});
	}
}

export default EsqueciSenhaController;
