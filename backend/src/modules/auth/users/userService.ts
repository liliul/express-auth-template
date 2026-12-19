import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import IsPasswordArgon2 from "../../../configs/argon2.ts";
import { AppError } from "../../../errors/appErrors/index.ts";
import logger from "../../../logger/pino.ts";
import { resolvePermissionsJwt } from "../../../utils/resolvePermissions.ts";
import EmailVerificadoAdapter from "../emailVerified/emailVerificadoAdapter.ts";
import AuthRefreshTokenRepository from "../refreshToken/authRefreshTokenRepository.ts";
import UserRepository from "./userRepository.ts";

class UserService {
	constructor(pool) {
		this.pool = pool;

		this.userRepository = new UserRepository(this.pool);
		this.authRefreshTokenRepository = new AuthRefreshTokenRepository(pool);
		this.emailVerificadoAdapter = new EmailVerificadoAdapter(this.pool);

		this.IsPasswordArgon2 = new IsPasswordArgon2();
	}

	async createUserService(name, email, password) {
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

			return verifiedEmail;
		} catch (error) {
			if (error.code === "23505" && error.constraint === "users_email_key") {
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

	async loginUserService(email, password) {
		const user = await this.userRepository.loginUserRepository(email);

		if (!user) {
			logger.warn({
				event: "USER_NOT_FOUND",
				email,
			});

			throw new AppError("ErrorPostgres login user service", 401);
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

			throw new AppError("ErrorLoginService senha errada.", 401);
		}

		const permissions = resolvePermissionsJwt(user.roles);

		const newAccessToken = jwt.sign(
			{
				roles: user.roles,
				permissions,
			},
			process.env.JWT_SECRET,
			{
				subject: user.id,
				expiresIn: process.env.JWT_EXPIRES_IN || "15m",
				algorithm: "HS256",
			},
		);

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

	async meUserService(id) {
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

	async updateNameService(userId, name) {
		await this.userRepository.updateNameRepository(userId, name);
	}

	async updatePasswordService(userId, password, newpassword) {
		const user = await this.userRepository.findByUpdatePassword(userId);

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

		const client = await this.pool.connect();
		try {
			await client.query("BEGIN");

			await this.userRepository.updatePasswordRepository(
				userId,
				hashedPassword,
				client,
			);

			await this.authRefreshTokenRepository.deleteByUserId(userId, client);

			await client.query("COMMIT");

			logger.info({
				event: "UPDATE_PASSWORD_SUCCESS",
				userId: user.id,
			});
		} catch (error) {
			await client.query("ROLLBACK");
			throw error;
		} finally {
			client.release();
		}
	}
}

export default UserService;
