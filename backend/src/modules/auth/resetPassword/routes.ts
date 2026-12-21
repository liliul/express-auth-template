import path from "node:path";
import type { Request, Response } from "express";
import express from "express";
import IsPasswordArgon2 from "../../../configs/argon2.ts";
import { pool } from "../../../database/postgres.ts";
import {
	publicRateLimit,
	resetPasswordRateLimit,
} from "../../../middlewares/rateLimit/rateLimit.ts";
import HashTokenService from "../../../utils/hashTokenService.ts";
import JwtTokenService from "../../../utils/jwtTokenService.ts";
import AuthRefreshTokenRepository from "../refreshToken/authRefreshTokenRepository.ts";
import { userRepository } from "../users/userContainer.ts";
import EsqueciSenhaController from "./esqueciSenhaController.ts";
import RestaurarSenhaController from "./restaurarSenhaControlle.ts";
import RestaurarSenhaRepository from "./restaurarSenhaRepository.ts";
import RestaurarSenhaService from "./restaurarSenhaService.ts";

const __dirname = path.resolve();

const resetPassword = express.Router();

const esqueciSenha = new EsqueciSenhaController(pool);

const restaurarSenhaRepository = new RestaurarSenhaRepository(pool);
const restaurarSenhaService = new RestaurarSenhaService({
	restaurarSenhaRepository: restaurarSenhaRepository,
	userRepository: userRepository,
	isPasswordArgon2: new IsPasswordArgon2(),
	authRefreshTokenRepository: new AuthRefreshTokenRepository(
		pool,
		new HashTokenService(),
	),
	jwtTokenService: new JwtTokenService(),
	pool: pool,
});
const restaurarSenha = new RestaurarSenhaController(restaurarSenhaService);

resetPassword.post(
	"/esqueci-senha",
	publicRateLimit("Esqueci senha"),
	esqueciSenha.forgotPassword,
);

resetPassword.post(
	"/restaurar-senha",
	resetPasswordRateLimit("Restaurar senha"),
	restaurarSenha.resetPassword,
);

resetPassword.get(
	"/restaurar-senha",
	resetPasswordRateLimit("Alterando senha"),
	(_: Request, res: Response) => {
		res.sendFile(path.join(__dirname, "public/restaurarSenha.html"));
	},
);

export default resetPassword;
