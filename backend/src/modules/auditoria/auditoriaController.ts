import type { AuditoriaAuth } from "./auditoriaRepository.ts";
import type AuditoriaService from "./auditoriaService.ts";

class AuditoriaController {
	private readonly auditoriaService: AuditoriaService;

	constructor(auditoriaService: AuditoriaService) {
		this.auditoriaService = auditoriaService;
	}

	async auditoriaSegura(data: AuditoriaAuth): Promise<void> {
		try {
			await this.auditoriaService.log(data);
		} catch (error) {
			console.error("Falha na auditoria", error);
		}
	}
}

export default AuditoriaController;
