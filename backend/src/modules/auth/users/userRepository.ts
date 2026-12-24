import type Database from "../../../database/database.ts";

export type Roles = "user" | "admin" | "super-admin";
export type User = {
	id: string;
	name: string;
	email: string;
	password: string;
	created_at: Date;
	roles: Roles[];
	email_verified: boolean;
};

export type CreateUserInput = Pick<User, "name" | "email" | "password">;
export type CreateUser = Pick<User, "id" | "name" | "email" | "created_at">;
export type LoginUser = Pick<
	User,
	"id" | "name" | "email" | "password" | "roles" | "email_verified"
>;
export type MeUser = Pick<User, "id" | "name" | "email" | "roles">;
export type InfoAuthUser = Pick<User, "id" | "roles">;
export type UpdateNameUser = Pick<User, "id" | "name">;
export type InfoPasswordUser = Pick<User, "id" | "password">;

class UserRepository {
	private readonly pool: Database;

	constructor(pool: Database) {
		this.pool = pool;
	}

	async createUserRepository({
		name,
		email,
		password,
	}: CreateUserInput): Promise<CreateUser> {
		const query = `
    INSERT INTO users (name, email, password)
    VALUES ($1, $2, $3)
    RETURNING id, name, email, created_at
  `;

		const values = [name, email, password];

		const { rows } = await this.pool.query<CreateUser>(query, values);
		return rows[0];
	}

	async loginUserRepository(email: string): Promise<LoginUser | undefined> {
		const query = `
      SELECT id, name, email, password, roles, email_verified
      FROM users
      WHERE email = $1
      LIMIT 1
    `;

		const { rows } = await this.pool.query<LoginUser>(query, [email]);
		return rows[0];
	}

	async meUserRepository(id: string): Promise<MeUser | undefined> {
		const query = `
      SELECT id, name, email, roles
      FROM users
      WHERE id = $1
      LIMIT 1
    `;

		const { rows } = await this.pool.query<MeUser>(query, [id]);
		return rows[0];
	}

	async findByUserId(id: string): Promise<InfoAuthUser | undefined> {
		const query = `
      SELECT id, roles
      FROM users
      WHERE id = $1
      LIMIT 1
    `;

		const { rows } = await this.pool.query<InfoAuthUser>(query, [id]);
		return rows[0];
	}

	async updateNameRepository(
		userId: string,
		name: string,
	): Promise<UpdateNameUser | undefined> {
		const query = `
      UPDATE users
      SET
        name = COALESCE($2, name)
      WHERE id = $1
      `;

		const value = [userId, name ?? null];
		const { rows } = await this.pool.query<UpdateNameUser>(query, value);

		return rows[0];
	}

	async findByInfoPassword(
		userId: string,
	): Promise<InfoPasswordUser | undefined> {
		const query = `
		 SELECT id, password FROM users WHERE id = $1 LIMIT 1
		`;
		const { rows } = await this.pool.query<InfoPasswordUser>(query, [userId]);

		return rows[0];
	}

	async updatePasswordRepository(
		userId: string,
		hashedPassword: string,
	): Promise<Pick<User, "id"> | undefined> {
		const query = `
      UPDATE users
      SET
        password = $2
      WHERE id = $1
	  RETURNING id
      `;

		const value = [userId, hashedPassword ?? null];
		const { rows } = await this.pool.query<Pick<User, "id">>(query, value);

		return rows[0];
	}

	async findByEmail(
		email: string,
	): Promise<Pick<User, "id" | "name" | "email"> | undefined> {
		const query = `
      SELECT id, name, email
      FROM users
      WHERE email = $1
      LIMIT 1
    `;

		const { rows } = await this.pool.query<Pick<User, "id" | "name" | "email">>(
			query,
			[email],
		);
		return rows[0];
	}
}

export default UserRepository;
