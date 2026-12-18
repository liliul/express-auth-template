import jwt from "jsonwebtoken";
import type { StringValue } from "ms";
import { env } from "../configs/env.ts";

export type AccessTokenPayload = {
	roles: string[];
	permissions: string[];
};

export type GenerateAccessToken = {
	userId: string;
	roles: string[];
	permissions: string[];
};

export interface IJwtTokenService {
	generateAccessToken(data: GenerateAccessToken): string;
}

class JwtTokenService implements IJwtTokenService {
	generateAccessToken({
		userId,
		roles,
		permissions,
	}: GenerateAccessToken): string {
		return jwt.sign(
			{
				roles,
				permissions,
			},
			env.JWT_SECRET,
			{
				subject: userId,
				expiresIn: env.JWT_EXPIRES_IN as StringValue,
				algorithm: "HS256",
			},
		);
	}
}

export default JwtTokenService;
