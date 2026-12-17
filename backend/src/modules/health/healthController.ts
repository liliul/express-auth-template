import type { Request, Response } from "express";
import type HealthRepository from "./healthRepository.ts";

class HealthController {
	private readonly healthRepository: HealthRepository;

	constructor(healthRepository: HealthRepository) {
		this.healthRepository = healthRepository;

		this.healthCheck = this.healthCheck.bind(this);
	}

	async healthCheck(_: Request, res: Response): Promise<Response> {
		try {
			const db = await this.healthRepository.checkDatabase();

			return res.json({
				status: "ok",
				database: db,
			});
		} catch (error) {
			console.error(error);

			return res.status(500).json({
				status: "error",
				message: "Erro interno",
			});
		}
	}
}

export default HealthController;
