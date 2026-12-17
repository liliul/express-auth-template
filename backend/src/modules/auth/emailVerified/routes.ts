import express from "express";
import { pool } from "../../../database/postgres.ts";
import logger from "../../../logger/pino.ts";
import EmailResendEmailVerifiedService from "../../mail/services/MailResendEmailVerfifiedService.ts";
import EmailVerifiedController from "./emailVerificadoController.ts";
import EmailVerificadoRepository from "./emailVerificadoRepository.ts";
import EmailVerifiedService from "./emailVerificadoService.ts";

const emailVerifiedRoutes = express.Router();

const emailVerificadoRepository = new EmailVerificadoRepository(pool);
const emailResendEmailVerifiedService = new EmailResendEmailVerifiedService(
	logger,
);
const emailVerifiedService = new EmailVerifiedService(
	{
		mailResendEmailVerifiedService: emailResendEmailVerifiedService,
		emailVerificadoRepository: emailVerificadoRepository,
	},
	pool,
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
