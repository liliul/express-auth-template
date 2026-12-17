import type AuditoriaRepository from "./auditoriaRepository.ts";
import type { AuditoriaAuth } from "./auditoriaRepository.ts";

class AuditoriaService {
	private readonly auditoriaRepository: AuditoriaRepository;

	constructor(auditoriaRepository: AuditoriaRepository) {
		this.auditoriaRepository = auditoriaRepository;
	}

	async log(data: AuditoriaAuth): Promise<void> {
		await this.auditoriaRepository.criandoAuditoriaAuth(data);
	}
}

export default AuditoriaService;
