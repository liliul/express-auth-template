import crypto from "node:crypto";
import type { Pool } from "pg";
import type IsPasswordArgon2 from "../../../configs/argon2.ts";
import { AppError } from "../../../errors/appErrors/index.ts";
import logger from "../../../logger/pino.ts";
import type JwtTokenService from "../../../utils/jwtTokenService.ts";
import { resolvePermissionsJwt } from "../../../utils/resolvePermissions.ts";
import type AuthRefreshTokenRepository from "../refreshToken/authRefreshTokenRepository.ts";
import type UserRepository from "../users/userRepository.ts";
import type RestaurarSenhaRepository from "./restaurarSenhaRepository.ts";

type RestaurarSenhaServiceDepedencies = {
	restaurarSenhaRepository: RestaurarSenhaRepository;
	userRepository: UserRepository;
	isPasswordArgon2: IsPasswordArgon2;
	authRefreshTokenRepository: AuthRefreshTokenRepository;
	jwtTokenService: JwtTokenService;
	pool: Pool;
};

class RestaurarSenhaService {
	private readonly restaurarSenhaRepository: RestaurarSenhaRepository;
	private readonly userRepository: UserRepository;
	private readonly isPasswordArgon2: IsPasswordArgon2;
	private readonly authRefreshTokenRepository: AuthRefreshTokenRepository;
	private readonly jwtTokenService: JwtTokenService;
	private readonly pool: Pool;

	constructor({
		restaurarSenhaRepository,
		userRepository,
		isPasswordArgon2,
		authRefreshTokenRepository,
		jwtTokenService,
		pool,
	}: RestaurarSenhaServiceDepedencies) {
		this.restaurarSenhaRepository = restaurarSenhaRepository;
		this.userRepository = userRepository;
		this.isPasswordArgon2 = isPasswordArgon2;
		this.authRefreshTokenRepository = authRefreshTokenRepository;
		this.jwtTokenService = jwtTokenService;
		this.pool = pool;
	}

	async resetPasswordService(token: string, newPassword: string) {
		if (!token) {
			throw new AppError("Token não informado", 401);
		}

		const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

		const hashedPassword =
			await this.isPasswordArgon2.hashPassword(newPassword);

		const client = await this.pool.connect();
		try {
			await client.query("BEGIN");

			const restaurarRegistro =
				await this.restaurarSenhaRepository.findValidByTokenHash(
					tokenHash,
					client,
				);

			if (!restaurarRegistro) {
				logger.warn({
					event: "PASSWORD_RESET_INVALID_TOKEN",
				});

				throw new AppError("Token inválido ou expirado", 400);
			}

			await this.userRepository.updatePasswordRepository(
				restaurarRegistro.user_id,
				hashedPassword,
				client,
			);

			await this.restaurarSenhaRepository.invalidateAll(
				restaurarRegistro.user_id,
				client,
			);

			await this.authRefreshTokenRepository.deleteByUserId(
				restaurarRegistro.user_id,
				client,
			);
			const userId = await this.userRepository.findByUserId(
				restaurarRegistro.user_id,
			);

			if (!userId) {
				throw new AppError("Busca pelo o user_id falhou ou não existe", 400);
			}

			const newRefreshToken = crypto.randomUUID();
			const permissions = resolvePermissionsJwt(userId?.roles);

			const newAccessToken = this.jwtTokenService.generateAccessToken({
				userId: userId?.id,
				roles: userId?.roles,
				permissions: permissions,
			});

			await this.authRefreshTokenRepository.create({
				userId: restaurarRegistro.user_id,
				token: newRefreshToken,
				expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
			});

			await client.query("COMMIT");

			logger.info({
				event: "PASSWORD_RESET_SUCCESS",
				userId: restaurarRegistro.user_id,
			});

			return {
				newAccessToken,
				newRefreshToken,
			};
		} catch (error: unknown) {
			try {
				await client.query("ROLLBACK");
			} catch (rollbackError) {
				logger.error({
					event: "PASSWORD_RESET_ROLLBACK_FAILED",
					error: rollbackError,
				});
			}

			logger.error({
				event: "PASSWORD_RESET_FAILED",
				error,
			});
		} finally {
			client.release();
		}
	}
}

export default RestaurarSenhaService;
