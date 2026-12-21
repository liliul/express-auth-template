import type { NextFunction, Request, Response } from "express";
import {
	authCookiesAccessTokenConfig,
	authCookiesRefreshTokenConfig,
} from "../../../configs/cookies.ts";
import { AppError } from "../../../errors/appErrors/index.ts";
import type RestaurarSenhaService from "./restaurarSenhaService.ts";
import { updatePasswordSchema } from "./schemaZod.ts";

class RestaurarSenhaController {
	private readonly restaurarSenhaService;

	constructor(restaurarSenhaService: RestaurarSenhaService) {
		this.restaurarSenhaService = restaurarSenhaService;

		this.resetPassword = this.resetPassword.bind(this);
	}

	async resetPassword(req: Request, res: Response, next: NextFunction) {
		try {
			const { newPassword } = updatePasswordSchema.parse(req.body);

			const token = req.body.token;

			const response = await this.restaurarSenhaService.resetPasswordService(
				token,
				newPassword,
			);

			if (!response) {
				throw new AppError("Falha na resposta do restar senha.", 400);
			}

			res.cookie(
				"accessToken",
				response.newAccessToken,
				authCookiesAccessTokenConfig,
			);

			res.cookie(
				"refreshToken",
				response.newRefreshToken,
				authCookiesRefreshTokenConfig,
			);

			return res.status(204).send();
		} catch (error) {
			next(error);
		}
	}
}

export default RestaurarSenhaController;
