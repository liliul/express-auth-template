import type { Request, Response } from "express";
import {
	authCookiesAccessTokenConfig,
	authCookiesRefreshTokenConfig,
	clearCookieConfig,
} from "../../../configs/cookies.ts";
import { AppError } from "../../../errors/appErrors/index.ts";
import type AuditoriaController from "../../auditoria/auditoriaController.ts";
import { AuditoriaAction } from "../../auditoria/domain/auditoriaActive.ts";
import type AuthRefreshTokenRepository from "./authRefreshTokenRepository.ts";
import type AuthRefreshTokenService from "./authRefreshTokenService.ts";

type AuthRefreshTokenControllerDependencies = {
	authRefreshTokenService: AuthRefreshTokenService;
	auditoriaController: AuditoriaController;
	authRefreshTokenRepository: AuthRefreshTokenRepository;
};

class AuthRefreshTokenController {
	private readonly authRefreshTokenService: AuthRefreshTokenService;
	private readonly auditoriaController: AuditoriaController;
	private readonly authRefreshTokenRepository: AuthRefreshTokenRepository;

	constructor({
		authRefreshTokenService,
		auditoriaController,
		authRefreshTokenRepository,
	}: AuthRefreshTokenControllerDependencies) {
		this.authRefreshTokenService = authRefreshTokenService;
		this.auditoriaController = auditoriaController;
		this.authRefreshTokenRepository = authRefreshTokenRepository;

		this.refresh = this.refresh.bind(this);
		this.logout = this.logout.bind(this);
	}

	async refresh(req: Request, res: Response) {
		const refreshToken = req.cookies.refreshToken;

		if (!refreshToken) {
			throw new AppError("Refresh token obrigatório", 400);
		}

		const tokenData =
			await this.authRefreshTokenService.refreshService(refreshToken);

		res.cookie(
			"accessToken",
			tokenData.accessToken,
			authCookiesAccessTokenConfig,
		);

		res.cookie(
			"refreshToken",
			tokenData.refreshToken,
			authCookiesRefreshTokenConfig,
		);

		return res.status(200).send();
	}

	async logout(req: Request, res: Response) {
		const refreshToken = req.cookies.refreshToken;

		if (!refreshToken) {
			throw new AppError("Refresh token obrigatório", 400);
		}

		const verificarTokenExiste =
			await this.authRefreshTokenRepository.findByToken(refreshToken);

		if (!verificarTokenExiste) {
			throw new AppError("Refresh token não existe no banco", 401);
		}

		try {
			await this.authRefreshTokenService.logoutService(refreshToken);

			res.clearCookie("accessToken", clearCookieConfig);

			res.clearCookie("refreshToken", clearCookieConfig);
		} finally {
			try {
				await this.auditoriaController.auditoriaSegura({
					userId: verificarTokenExiste.userId,
					action: AuditoriaAction.LOGOUT,
					ip: req.ip,
					userAgent: req.headers["user-agent"],
				});
			} catch (err) {
				console.error("Falha ao auditar LOGOUT", err);
			}
		}

		return res.status(204).send();
	}
}

export default AuthRefreshTokenController;
