import crypto from "node:crypto";
import { AppError } from "../../../errors/appErrors/index.ts";
import logger from "../../../logger/pino.ts";
import type UserRepository from "../users/userRepository.ts";
import type MailResendEmailVerifiedService from "./mailService.ts";
import type RestaurarSenhaRepository from "./restaurarSenhaRepository.ts";

type EsqueciSenhaServiceDepedencies = {
	userRepository: UserRepository;
	restaurarSenhaRepository: RestaurarSenhaRepository;
	mailService: MailResendEmailVerifiedService;
};

class EsqueciSenhaService {
	private readonly userRepository: UserRepository;
	private readonly restaurarSenhaRepository: RestaurarSenhaRepository;
	private readonly mailService: MailResendEmailVerifiedService;

	constructor({
		userRepository,
		restaurarSenhaRepository,
		mailService,
	}: EsqueciSenhaServiceDepedencies) {
		this.userRepository = userRepository;
		this.restaurarSenhaRepository = restaurarSenhaRepository;
		this.mailService = mailService;
	}

	async forgotPasswordService(email: string) {
		const user = await this.userRepository.findByEmail(email);

		if (!user) {
			logger.warn({
				event: "PASSWORD_RESET_EMAIL_NOT_FOUND",
				email,
			});

			throw new AppError("Error buscar user via email em esqueci senha.", 401);
		}

		const rawToken = crypto.randomBytes(32).toString("hex");

		const tokenHash = crypto
			.createHash("sha256")
			.update(rawToken)
			.digest("hex");

		await this.restaurarSenhaRepository.create({
			userId: user.id,
			tokenHash: tokenHash,
		});

		logger.info({
			event: "PASSWORD_RESET_REQUESTED",
			userId: user.id,
		});

		await this.mailService.sendResetEmail(user.email, rawToken);
	}
}

export default EsqueciSenhaService;
