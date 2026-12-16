import cookieParser from "cookie-parser";
import express from "express";
import { corsMiddleware } from "./configs/cors.ts";
import { helmetConfig } from "./configs/helmet.ts";
import { pool } from "./database/postgres.ts";
import CronAgendamentos from "./jobs/cronTabAgendamentos.ts";
import logger from "./logger/pino.ts";
import ErrorGlobal from "./middlewares/err/errorHandler.ts";
import requestGlobal from "./middlewares/loggerGlobal/request.ts";
import superAdminRoutes from "./modules/admins/superAdmin/routes/routes.ts";
import emailVerifiedRoutes from "./modules/auth/emailVerified/routes.ts";
import authRefresToken from "./modules/auth/refreshToken/routes.ts";
import resetPassword from "./modules/auth/resetPassword/routes.ts";
import userRoutes from "./modules/auth/users/routes.ts";
import healthRoutes from "./modules/health/routes.ts";

const cronAgendamentos = new CronAgendamentos(pool, logger);
cronAgendamentos.limpandoRefreshTokenExpirados();
cronAgendamentos.limpandoTokensExpiradosEsqueceuSenha();

const app = express();

const errorGlobal = new ErrorGlobal();

app.set("trust proxy", 1);
app.use(corsMiddleware);
app.use(cookieParser());
app.use(express.json());
app.use(helmetConfig);
app.use(express.urlencoded({ extended: true }));
app.use(requestGlobal);

app.use("/health", healthRoutes);
app.use("/user", userRoutes);
app.use("/auth", authRefresToken);
app.use("/superadmin", superAdminRoutes);
app.use("/auth", resetPassword);
app.use("/auth", emailVerifiedRoutes);

app.use(errorGlobal.errorHandler);

export default app;
