import { Router } from "express";
import { pool } from "../../database/postgres.ts";
import HealthController from "./healthController.ts";
import HealthRepository from "./healthRepository.ts";

const healthRoutes = Router();
const contoller = new HealthController(new HealthRepository(pool));

healthRoutes.get("/", contoller.healthCheck);

export default healthRoutes;
