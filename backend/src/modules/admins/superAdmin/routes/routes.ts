import express from "express";
import { constsRateLimit, constsRole } from "#consts";
import { pool } from "../../../../database/postgres.ts";
import AuthRoutesJwt from "../../../../middlewares/jwt/authRoutesJwt.ts";
import Policies from "../../../../middlewares/jwt/policies.ts";
import { authRateLimit } from "../../../../middlewares/rateLimit/rateLimit.ts";
import SuperAdminController from "../controller/superAdminController.ts";

const superAdminRoutes = express.Router();
const JWT = new AuthRoutesJwt();
const policies = new Policies();

const superAdminController = new SuperAdminController(pool);

superAdminRoutes.post(
	"/roles/:id",
	JWT.auth,
	authRateLimit(constsRateLimit.SUPERADMIN_NEWROLE_RATELIMIT),
	JWT.garantirRole(constsRole.ROLES_SUPERADMIN),
	JWT.validarPermissao(constsRole.PERMISSIONS_SUPER_ADMIN),
	JWT.garantirPolitica(policies.alterarRole),
	superAdminController.alterarRole,
);
export default superAdminRoutes;
