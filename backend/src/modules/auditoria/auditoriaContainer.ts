import { pool } from "../../database/postgres.ts";
import AuditoriaController from "./auditoriaController.ts";
import AuditoriaRepository from "./auditoriaRepository.ts";
import AuditoriaService from "./auditoriaService.ts";

const auditoriaRepository = new AuditoriaRepository(pool);
const auditoriaService = new AuditoriaService(auditoriaRepository);
const auditoriaController = new AuditoriaController(auditoriaService);

export { auditoriaController, auditoriaRepository, auditoriaService };
