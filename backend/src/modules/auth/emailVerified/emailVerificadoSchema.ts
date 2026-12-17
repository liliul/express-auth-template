import { z } from "zod";

export const emailUserSchema = z.object({
	email: z.string().email("Email inválido"),
});

export const userIdSchema = z.string().uuid();

export const emailTokenSchema = z.string().length(64, "Token inválido");

export const urlSchema = z.object({
	url: z.string().url("URL inválida"),
});

export type EmailTokenDto = z.infer<typeof emailTokenSchema>;
export type EmailUserDto = z.infer<typeof emailUserSchema>;
export type UserIdDto = z.infer<typeof userIdSchema>;
export type UrlDto = z.infer<typeof urlSchema>;
