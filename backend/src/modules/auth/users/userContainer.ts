import IsPasswordArgon2 from "../../../configs/argon2.ts";
import Database from "../../../database/database.ts";
import { pool } from "../../../database/postgres.ts";
import HashTokenService from "../../../utils/hashTokenService.ts";
import JwtTokenService from "../../../utils/jwtTokenService.ts";
import { auditoriaController } from "../../auditoria/auditoriaContainer.ts";
import EmailVerificadoAdapter from "../emailVerified/emailVerificadoAdapter.ts";
import AuthRefreshTokenRepository from "../refreshToken/authRefreshTokenRepository.ts";
import UserController from "./userController.ts";
import UserRepository from "./userRepository.ts";
import UserService from "./userService.ts";

const database = new Database(pool);

const userRepository = new UserRepository(database);
const userService = new UserService({
	userRepository,
	authRefreshTokenRepository: new AuthRefreshTokenRepository(
		database,
		new HashTokenService(),
	),
	emailVerificadoAdapter: new EmailVerificadoAdapter(database),
	IsPasswordArgon2: new IsPasswordArgon2(),
	pool: database,
	jwtTokenService: new JwtTokenService(),
});

const userController = new UserController({
	userService,
	auditoriaController,
});

export { userController, userRepository, userService };
