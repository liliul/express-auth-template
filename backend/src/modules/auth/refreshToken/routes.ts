import exepress from "express";
import { constsRateLimit } from "../../../consts/index.ts";
import Database from "../../../database/database.ts";
import { pool } from "../../../database/postgres.ts";
import AuthRoutesJwt from "../../../middlewares/jwt/authRoutesJwt.ts";
import { refreshRateLimit } from "../../../middlewares/rateLimit/rateLimit.ts";
import HashTokenService from "../../../utils/hashTokenService.ts";
import JwtTokenService from "../../../utils/jwtTokenService.ts";
import { auditoriaController } from "../../auditoria/auditoriaContainer.ts";
import { userRepository } from "../users/userContainer.ts";
import AuthRefreshTokenController from "./authRefreshTokenController.ts";
import AuthRefreshTokenRepository from "./authRefreshTokenRepository.ts";
import AuthRefreshTokenService from "./authRefreshTokenService.ts";

const authRefresToken = exepress.Router();

const database = new Database(pool);

const hashTokenService = new HashTokenService();
const repository = new AuthRefreshTokenRepository(database, hashTokenService);
const service = new AuthRefreshTokenService({
	authRefreshTokenRepository: repository,
	userRepository: userRepository,
	jwtTokenService: new JwtTokenService(),
});
const authRefreshTokenController = new AuthRefreshTokenController({
	authRefreshTokenService: service,
	auditoriaController: auditoriaController,
	authRefreshTokenRepository: repository,
});
const JWT = new AuthRoutesJwt();

authRefresToken.post(
	"/refresh",
	JWT.authRefreshToken,
	refreshRateLimit(constsRateLimit.REFRESH_RATELIMIT),
	authRefreshTokenController.refresh,
);
authRefresToken.post(
	"/logout",
	JWT.authRefreshToken,
	refreshRateLimit(constsRateLimit.REFRESH_LOGOUT_RATELIMIT),
	authRefreshTokenController.logout,
);

export default authRefresToken;
