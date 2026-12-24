import { z } from "zod";

const passwordRules = z
	.string()
	.min(8, "Mínimo de 8 caracteres")
	.regex(/[A-Z]/, "Precisa de letra maiúscula")
	.regex(/[0-9]/, "Precisa de número");

export const createUserSchema = z.object({
	name: z.string().min(3, "Nome é obrigatório"),
	email: z.email("Email inválido"),
	password: passwordRules,
});

export const loginSchema = z.object({
	email: z.email("Email inválido"),
	password: z.string().min(8, "Senha obrigatória"),
});

export const updateUserSchema = z.object({
	name: z.string().min(3, "Nome muito curto"),
});

export const updatePasswordSchema = z.object({
	password: z.string().min(8, "Senha muito curta"),
	newpassword: passwordRules,
});

export type CreateUserDto = z.infer<typeof createUserSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
export type UpdateUserDto = z.infer<typeof updateUserSchema>;
export type UpdatePasswordDto = z.infer<typeof updatePasswordSchema>;
