import exepress from "express";
import { constsRateLimit } from "../../../consts/index.ts";
import { pool } from "../../../database/postgres.ts";
import AuthRoutesJwt from "../../../middlewares/jwt/authRoutesJwt.ts";
import { refreshRateLimit } from "../../../middlewares/rateLimit/rateLimit.ts";
import HashTokenService from "../../../utils/hashTokenService.ts";
import JwtTokenService from "../../../utils/jwtTokenService.ts";
import { auditoriaController } from "../../auditoria/auditoriaContainer.ts";
import UserRepository from "../users/userRepository.ts";
import AuthRefreshTokenController from "./authRefreshTokenController.ts";
import AuthRefreshTokenRepository from "./authRefreshTokenRepository.ts";
import AuthRefreshTokenService from "./authRefreshTokenService.ts";

const authRefresToken = exepress.Router();

const hashTokenService = new HashTokenService();
const repository = new AuthRefreshTokenRepository(pool, hashTokenService);
const service = new AuthRefreshTokenService({
	authRefreshTokenRepository: repository,
	userRepository: new UserRepository(pool),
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
