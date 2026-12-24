import crypto from "node:crypto";
import { AppError } from "../../../errors/appErrors/index.ts";
import type { IJwtTokenService } from "../../../utils/jwtTokenService.ts";
import { resolvePermissionsJwt } from "../../../utils/resolvePermissions.ts";
import type UserRepository from "../users/userRepository.ts";
import type AuthRefreshTokenRepository from "./authRefreshTokenRepository.ts";

type AuthRefreshTokenServiceDepedencies = {
	authRefreshTokenRepository: AuthRefreshTokenRepository;
	userRepository: UserRepository;
	jwtTokenService: IJwtTokenService;
};

class AuthRefreshTokenService {
	private readonly authRefreshTokenRepository;
	private readonly userRepository;
	private readonly jwtTokenService;

	constructor({
		authRefreshTokenRepository,
		userRepository,
		jwtTokenService,
	}: AuthRefreshTokenServiceDepedencies) {
		this.authRefreshTokenRepository = authRefreshTokenRepository;
		this.userRepository = userRepository;
		this.jwtTokenService = jwtTokenService;
	}
	async refreshService(refreshToken: string) {
		const token =
			await this.authRefreshTokenRepository.findByToken(refreshToken);

		if (!token) {
			throw new AppError("Refresh token não existe no banco", 401);
		}

		await this.authRefreshTokenRepository.deleteById(token.id);

		const newRefreshToken = crypto.randomUUID();

		await this.authRefreshTokenRepository.create({
			userId: token.userId,
			token: newRefreshToken,
			expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
		});

		const userId = await this.userRepository.findByUserId(token.userId);

		if (!userId) {
			throw new AppError("Busca pelo o user_id falhou ou não existe", 401);
		}

		const permissions = resolvePermissionsJwt(userId.roles);

		const newAccessToken = this.jwtTokenService.generateAccessToken({
			userId: userId.id,
			roles: Array.isArray(userId.roles) ? userId.roles : [userId.roles],
			permissions: permissions,
		});

		return {
			accessToken: newAccessToken,
			refreshToken: newRefreshToken,
		};
	}

	async logoutService(refreshToken: string): Promise<void> {
		const verificarTokenExiste =
			await this.authRefreshTokenRepository.findByToken(refreshToken);

		if (!verificarTokenExiste) {
			throw new AppError("Refresh token não existe no banco", 401);
		}

		await this.authRefreshTokenRepository.deleteByToken(refreshToken);
	}
}

export default AuthRefreshTokenService;
