import type { Request, Response } from "express";
import {
	authCookiesAccessTokenConfig,
	authCookiesRefreshTokenConfig,
} from "../../../configs/cookies.ts";
import type AuditoriaController from "../../auditoria/auditoriaController.ts";
import { AuditoriaAction } from "../../auditoria/domain/auditoriaActive.ts";
import type {
	CreateUserDto,
	LoginDto,
	UpdatePasswordDto,
	UpdateUserDto,
} from "./userSchema.ts";
import {
	createUserSchema,
	loginSchema,
	updatePasswordSchema,
	updateUserSchema,
} from "./userSchema.ts";
import type UserService from "./userService.ts";

type UserControllerDependencies = {
	userService: UserService;
	auditoriaController: AuditoriaController;
};

class UserController {
	private readonly userService: UserService;
	private readonly auditoriaController: AuditoriaController;

	constructor({
		userService,
		auditoriaController,
	}: UserControllerDependencies) {
		this.userService = userService;
		this.auditoriaController = auditoriaController;

		this.create = this.create.bind(this);
		this.login = this.login.bind(this);
		this.me = this.me.bind(this);
		this.updateName = this.updateName.bind(this);
		this.updatePassword = this.updatePassword.bind(this);
	}

	async create(req: Request, res: Response) {
		const { name, email, password }: CreateUserDto = createUserSchema.parse(
			req.body,
		);

		const user = await this.userService.createUserService(
			name,
			email,
			password,
		);

		req.logger.info({ event: "AUTH_CREATED_SUCCESS" });

		return res.status(201).json(user);
	}

	async login(req: Request, res: Response) {
		const { email, password }: LoginDto = loginSchema.parse(req.body);

		try {
			const response = await this.userService.loginUserService(email, password);

			try {
				await this.auditoriaController.auditoriaSegura({
					userId: response.userId,
					email: response.email,
					action: AuditoriaAction.LOGIN_SUCCESS,
					ip: req.ip,
					userAgent: req.headers["user-agent"],
				});
			} catch (err) {
				console.error("Falha ao auditar LOGIN_SUCCESS", err);
			}

			res.cookie(
				"accessToken",
				response.accessToken,
				authCookiesAccessTokenConfig,
			);

			res.cookie(
				"refreshToken",
				response.refreshToken,
				authCookiesRefreshTokenConfig,
			);

			req.logger.info({
				event: "AUTH_LOGIN_SUCCESS",
				userId: response?.userId,
			});

			return res.status(200).send();
		} catch (error) {
			try {
				await this.auditoriaController.auditoriaSegura({
					email,
					action: AuditoriaAction.LOGIN_FAIL,
					ip: req.ip,
					userAgent: req.headers["user-agent"],
				});
			} catch (err) {
				console.error("Falha ao auditar LOGIN_FAIL", err);
			}

			req.logger.warn({
				event: "AUTH_LOGIN_FAIL",
				email,
				ip: req.ip,
			});

			throw error;
		}
	}

	async me(req: Request, res: Response) {
		const userId = req.user?.id;
		if (!userId) {
			return res.status(401).json({ message: "Usuário não autenticado" });
		}

		const permissions = req.user?.permissions ?? [];

		const response = await this.userService.meUserService(userId);

		const data = {
			response,
			permissions,
		};

		req.logger.info({
			event: "USER_ME_FETCHED",
			userId,
		});

		return res.status(200).json(data);
	}

	async updateName(req: Request, res: Response) {
		const userId = req.user?.id;

		if (!userId) {
			req.logger.warn({ event: "AUTH_REQUIRED" });

			return res.status(401).json({ message: "Usuário não autenticado" });
		}

		const { name }: UpdateUserDto = updateUserSchema.parse(req.body);

		await this.userService.updateNameService(userId, name);

		req.logger.info({ event: "USER_NAME_UPDATED", userId });

		return res.status(204).send();
	}

	async updatePassword(req: Request, res: Response) {
		const userId = req.user?.id;

		if (!userId || typeof userId !== "string") {
			req.logger.warn({ event: "AUTH_REQUIRED" });

			return res.status(401).json({ message: "Usuário não autenticado" });
		}

		const { password, newpassword }: UpdatePasswordDto =
			updatePasswordSchema.parse(req.body);

		await this.userService.updatePasswordService(userId, password, newpassword);

		req.logger.info({ event: "USER_NEWPASSWORD_UPDATED", userId });

		return res.status(204).send();
	}
}

export default UserController;
