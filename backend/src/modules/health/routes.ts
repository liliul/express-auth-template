import { Router } from "express";
import { pool } from "../../database/postgres.ts";
import HealthController from "./healthController.ts";

const healthRoutes = Router();

const healthController = new HealthController(pool);
healthRoutes.get("/", healthController.healthCheck);

export default healthRoutes;
