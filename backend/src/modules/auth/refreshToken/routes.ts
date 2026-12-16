import exepress from "express";
import { constsRateLimit } from "../../../consts/index.ts";
import { pool } from "../../../database/postgres.ts";
import AuthRoutesJwt from "../../../middlewares/jwt/authRoutesJwt.ts";
import { refreshRateLimit } from "../../../middlewares/rateLimit/rateLimit.ts";
import AuthRefreshTokenController from "./authRefreshTokenController.ts";

const authRefresToken = exepress.Router();

const authRefreshTokenController = new AuthRefreshTokenController(pool);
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
