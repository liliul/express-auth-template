import path from "node:path";
import type { Request, Response } from "express";
import express from "express";
import IsPasswordArgon2 from "../../../configs/argon2.ts";
import Database from "../../../database/database.ts";
import { pool } from "../../../database/postgres.ts";
import logger from "../../../logger/pino.ts";
import {
	publicRateLimit,
	resetPasswordRateLimit,
} from "../../../middlewares/rateLimit/rateLimit.ts";
import HashTokenService from "../../../utils/hashTokenService.ts";
import JwtTokenService from "../../../utils/jwtTokenService.ts";
import AuthRefreshTokenRepository from "../refreshToken/authRefreshTokenRepository.ts";
import { userRepository } from "../users/userContainer.ts";
import EsqueciSenhaController from "./esqueciSenhaController.ts";
import EsqueciSenhaService from "./esqueciSenhaService.ts";
import MailService from "./mailService.ts";
import RestaurarSenhaController from "./restaurarSenhaControlle.ts";
import RestaurarSenhaRepository from "./restaurarSenhaRepository.ts";
import RestaurarSenhaService from "./restaurarSenhaService.ts";

const __dirname = path.resolve();

const resetPassword = express.Router();

const database = new Database(pool);

const restaurarSenhaRepository = new RestaurarSenhaRepository(database);
const restaurarSenhaService = new RestaurarSenhaService({
	restaurarSenhaRepository: restaurarSenhaRepository,
	userRepository: userRepository,
	isPasswordArgon2: new IsPasswordArgon2(),
	authRefreshTokenRepository: new AuthRefreshTokenRepository(
		database,
		new HashTokenService(),
	),
	jwtTokenService: new JwtTokenService(),
	pool: database,
});

const restaurarSenha = new RestaurarSenhaController(restaurarSenhaService);

const esqueciSenhaService = new EsqueciSenhaService({
	userRepository,
	restaurarSenhaRepository,
	mailService: new MailService(logger),
});
const esqueciSenha = new EsqueciSenhaController(esqueciSenhaService);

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
