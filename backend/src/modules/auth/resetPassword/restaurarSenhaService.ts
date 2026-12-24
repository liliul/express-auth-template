import crypto from "node:crypto";
import type IsPasswordArgon2 from "../../../configs/argon2.ts";
import type Database from "../../../database/database.ts";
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
	pool: Database;
};

class RestaurarSenhaService {
	private readonly restaurarSenhaRepository: RestaurarSenhaRepository;
	private readonly userRepository: UserRepository;
	private readonly isPasswordArgon2: IsPasswordArgon2;
	private readonly authRefreshTokenRepository: AuthRefreshTokenRepository;
	private readonly jwtTokenService: JwtTokenService;
	private readonly pool: Database;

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

		const result = await this.pool.transaction(async () => {
			const restaurarRegistro =
				await this.restaurarSenhaRepository.findValidByTokenHash(tokenHash);

			if (!restaurarRegistro) {
				throw new AppError("Token inválido ou expirado", 400);
			}

			const user = await this.userRepository.findByUserId(
				restaurarRegistro.user_id,
			);

			if (!user) {
				throw new AppError("Usuário não encontrado", 404);
			}

			await this.userRepository.updatePasswordRepository(
				user.id,
				hashedPassword,
			);

			await this.restaurarSenhaRepository.invalidateAll(user.id);

			await this.authRefreshTokenRepository.deleteByUserId(user.id);

			const newRefreshToken = crypto.randomBytes(32).toString("hex");

			const permissions = resolvePermissionsJwt(user?.roles);

			const newAccessToken = this.jwtTokenService.generateAccessToken({
				userId: user.id,
				roles: Array.isArray(user.roles) ? user.roles : [user.roles],
				permissions: permissions,
			});

			await this.authRefreshTokenRepository.create({
				userId: user.id,
				token: newRefreshToken,
				expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
			});

			return {
				userId: user.id,
				newAccessToken,
				newRefreshToken,
			};
		});

		logger.info({
			event: "PASSWORD_RESET_SUCCESS",
			userId: result.userId,
		});

		return {
			newAccessToken: result.newAccessToken,
			newRefreshTokn: result.newRefreshToken,
		};
	}
}

export default RestaurarSenhaService;
