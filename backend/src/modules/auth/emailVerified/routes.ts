import express from "express";
import Database from "../../../database/database.ts";
import { pool } from "../../../database/postgres.ts";
import logger from "../../../logger/pino.ts";
import EmailResendEmailVerifiedService from "../../mail/services/MailResendEmailVerfifiedService.ts";
import EmailVerifiedController from "./emailVerificadoController.ts";
import EmailVerificadoRepository from "./emailVerificadoRepository.ts";
import EmailVerifiedService from "./emailVerificadoService.ts";

const emailVerifiedRoutes = express.Router();
const databse = new Database(pool);

const emailVerificadoRepository = new EmailVerificadoRepository(databse);
const emailResendEmailVerifiedService = new EmailResendEmailVerifiedService(
	logger,
);
const emailVerifiedService = new EmailVerifiedService(
	{
		mailResendEmailVerifiedService: emailResendEmailVerifiedService,
		emailVerificadoRepository: emailVerificadoRepository,
	},
	databse,
);
const emailVerifiedController = new EmailVerifiedController({
	emailVerifiedService: emailVerifiedService,
});

emailVerifiedRoutes.get(
	"/email-verified",
	emailVerifiedController.emailVerifield,
);

// emailVerifiedRoutes.get(
// 	"/resend-verification",
// 	(req, res) => {
// 		res.sendFile(path.join(__dirname, "public/reenvioConfirmarEmail.html"));
// 	},
// );

// emailVerifiedRoutes.post("/email-verified", emailVerifiedController.emailVerifield)
emailVerifiedRoutes.post(
	"/resend-verification",
	emailVerifiedController.reenviarEmailVerificado,
);

export default emailVerifiedRoutes;
