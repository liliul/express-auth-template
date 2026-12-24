import crypto from "node:crypto";
import type IsPasswordArgon2 from "../../../configs/argon2.ts";
import type Database from "../../../database/database.ts";
import { AppError } from "../../../errors/appErrors/index.ts";
import logger from "../../../logger/pino.ts";
import type JwtTokenService from "../../../utils/jwtTokenService.ts";
import { resolvePermissionsJwt } from "../../../utils/resolvePermissions.ts";
import type EmailVerificadoAdapter from "../emailVerified/emailVerificadoAdapter.ts";
import type AuthRefreshTokenRepository from "../refreshToken/authRefreshTokenRepository.ts";
import type UserRepository from "./userRepository.ts";

class UserService {
	private readonly userRepository: UserRepository;
	private readonly authRefreshTokenRepository: AuthRefreshTokenRepository;
	private readonly emailVerificadoAdapter: EmailVerificadoAdapter;
	private readonly IsPasswordArgon2: IsPasswordArgon2;
	private readonly pool: Database;
	private readonly jwtTokenService: JwtTokenService;

	constructor({
		userRepository,
		authRefreshTokenRepository,
		emailVerificadoAdapter,
		IsPasswordArgon2,
		pool,
		jwtTokenService,
	}: {
		userRepository: UserRepository;
		authRefreshTokenRepository: AuthRefreshTokenRepository;
		emailVerificadoAdapter: EmailVerificadoAdapter;
		IsPasswordArgon2: IsPasswordArgon2;
		pool: Database;
		jwtTokenService: JwtTokenService;
	}) {
		this.userRepository = userRepository;
		this.authRefreshTokenRepository = authRefreshTokenRepository;
		this.emailVerificadoAdapter = emailVerificadoAdapter;
		this.IsPasswordArgon2 = IsPasswordArgon2;
		this.pool = pool;
		this.jwtTokenService = jwtTokenService;
	}

	async createUserService(
		name: string,
		email: string,
		password: string,
	): Promise<string> {
		const passwordHash = await this.IsPasswordArgon2.hashPassword(password);

		try {
			const user = await this.userRepository.createUserRepository({
				name,
				email,
				password: passwordHash,
			});

			if (!user) {
				logger.warn({
					event: "USER_NOT_FOUND",
				});

				throw new AppError("ErroPostgres criando user service", 500);
			}

			const verifiedEmail =
				await this.emailVerificadoAdapter.verificandoEmailUser(
					user.id,
					user.email,
				);

			logger.info({
				event: "CREATE_USER_SUCCESS",
				userId: user.id,
			});

			return verifiedEmail.message;
		} catch (error: unknown) {
			if (
				error instanceof Error &&
				(error as { code?: string }).code === "23505" &&
				(error as { constraint?: string }).constraint === "users_email_key"
			) {
				logger.warn({
					event: "USER_EMAIL_ALREADY_EXISTS",
					email,
				});

				throw new AppError(
					"Não foi possível criar a conta com esses dados.",
					409,
				);
			}

			throw error;
		}
	}

	async loginUserService(email: string, password: string) {
		const user = await this.userRepository.loginUserRepository(email);

		if (!user) {
			logger.warn({
				event: "USER_NOT_FOUND",
				email,
			});

			throw new AppError("ErrorPostgres Email ou senha invalidos.", 401);
		}

		if (!user.email_verified) {
			throw new AppError("Confirme seu e-mail antes de entrar.", 403);
		}

		const passwordMatch = await this.IsPasswordArgon2.verifyPassword(
			password,
			user.password,
		);

		if (!passwordMatch) {
			logger.warn({
				event: "INVALID_PASSWORD_ATTEMPT",
				userId: user.id,
			});

			throw new AppError("ErrorLoginService Email ou senha invalidos.", 401);
		}

		const permissions = resolvePermissionsJwt(user.roles);

		const newAccessToken = this.jwtTokenService.generateAccessToken({
			userId: user.id,
			roles: user.roles,
			permissions: permissions,
		});

		const newRefreshToken = crypto.randomUUID();

		await this.authRefreshTokenRepository.create({
			userId: user.id,
			token: newRefreshToken,
			expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
		});

		logger.info({
			event: "AUTH_LOGIN_REQUEST",
			userId: user.id,
		});

		return {
			accessToken: newAccessToken,
			refreshToken: newRefreshToken,
			userId: user.id,
			email,
		};
	}

	async meUserService(id: string) {
		const user = await this.userRepository.meUserRepository(id);

		if (!user) {
			logger.warn({
				event: "USER_NOT_FOUND",
			});

			throw new AppError(
				"ErrorPostgres id usuario pode não existir me service",
				500,
			);
		}

		logger.info({
			event: "ME_REQUEST",
			userId: user.id,
		});
		return user;
	}

	async updateNameService(userId: string, name: string) {
		await this.userRepository.updateNameRepository(userId, name);
	}

	async updatePasswordService(
		userId: string,
		password: string,
		newpassword: string,
	) {
		const user = await this.userRepository.findByInfoPassword(userId);

		if (!user) {
			logger.warn({
				event: "USER_NOT_FOUND",
			});

			throw new AppError("Usuário não encontrado", 404);
		}

		const verificaPasswords = await this.IsPasswordArgon2.verifyPassword(
			password,
			user.password,
		);

		if (!verificaPasswords) {
			logger.warn({
				event: "VERIFY_PASSWORD_FOUND",
				userId: user.id,
			});

			throw new AppError(
				"ErrorUpdatePassword verificação da senha deu errada.",
			);
		}

		const verificarNovaPassword = await this.IsPasswordArgon2.verifyPassword(
			newpassword,
			user.password,
		);

		if (verificarNovaPassword) {
			logger.warn({
				event: "CURRENT_PASSWORD_FOUND",
				userId: user.id,
			});

			throw new AppError("A nova senha deve ser diferente da atual", 400);
		}

		const hashedPassword =
			await this.IsPasswordArgon2.hashPassword(newpassword);

		await this.pool.transaction(async () => {
			await this.userRepository.updatePasswordRepository(
				userId,
				hashedPassword,
			);

			await this.authRefreshTokenRepository.deleteByUserId(userId);
		});

		logger.info({
			event: "UPDATE_PASSWORD_SUCCESS",
			userId: user.id,
		});
	}
}

export default UserService;
