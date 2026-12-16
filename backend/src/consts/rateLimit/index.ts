type RateLimitType = string;

export const USER_CREATE_RATELIMIT: RateLimitType = "Criar a conta";
export const USER_LOGIN_RATELIMIT: RateLimitType = "Login";
export const USER_ME_RATELIMIT: RateLimitType =
	"Chamada na rota buscando informações do usuario";
export const USER_UPDATE_RATELIMIT: RateLimitType =
	"Atualizar informações do usuario";
export const USER_UPDATEPASSWORD_RETALIMIT: RateLimitType =
	"Atualizar senha do usuario";

export const REFRESH_RATELIMIT: RateLimitType = "Fazer refresh token";
export const REFRESH_LOGOUT_RATELIMIT: RateLimitType = "Fazer logout";

export const SUPERADMIN_NEWROLE_RATELIMIT: RateLimitType =
	"Alterar a role do usuario";
