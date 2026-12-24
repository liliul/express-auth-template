import Database from "../../../database/database.ts";
import { pool } from "../../../database/postgres.ts";
import HashTokenService from "../../../utils/hashTokenService.ts";
import JwtTokenService from "../../../utils/jwtTokenService.ts";
import { auditoriaController } from "../../auditoria/auditoriaContainer.ts";
import { userRepository } from "../users/userContainer.ts";
import AuthRefreshTokenController from "./authRefreshTokenController.ts";
import AuthRefreshTokenRepository from "./authRefreshTokenRepository.ts";
import AuthRefreshTokenService from "./authRefreshTokenService.ts";

const database = new Database(pool);

const hashTokenService = new HashTokenService();
const authRefreshTokenRepository = new AuthRefreshTokenRepository(
	database,
	hashTokenService,
);
const authRefreshTokenService = new AuthRefreshTokenService({
	authRefreshTokenRepository: authRefreshTokenRepository,
	userRepository: userRepository,
	jwtTokenService: new JwtTokenService(),
});
const authRefreshTokenController = new AuthRefreshTokenController({
	authRefreshTokenService: authRefreshTokenService,
	auditoriaController: auditoriaController,
	authRefreshTokenRepository: authRefreshTokenRepository,
});

export {
	authRefreshTokenController,
	authRefreshTokenRepository,
	authRefreshTokenService,
};
