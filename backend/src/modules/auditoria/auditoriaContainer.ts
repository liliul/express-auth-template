import Database from "../../database/database.ts";
import { pool } from "../../database/postgres.ts";
import AuditoriaController from "./auditoriaController.ts";
import AuditoriaRepository from "./auditoriaRepository.ts";
import AuditoriaService from "./auditoriaService.ts";

const database = new Database(pool);

const auditoriaRepository = new AuditoriaRepository(database);
const auditoriaService = new AuditoriaService(auditoriaRepository);
const auditoriaController = new AuditoriaController(auditoriaService);

export { auditoriaController, auditoriaRepository, auditoriaService };
