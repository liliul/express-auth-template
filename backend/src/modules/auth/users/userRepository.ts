class UserRepository {
	constructor(pool) {
		this.pool = pool;
	}

	async createUserRepository({ name, email, password }) {
		const query = `
    INSERT INTO users (name, email, password)
    VALUES ($1, $2, $3)
    RETURNING id, name, email, created_at
  `;

		const values = [name, email, password];

		const { rows } = await this.pool.query(query, values);
		return rows[0];
	}

	async loginUserRepository(email) {
		const query = `
      SELECT id, name, email, password, roles, email_verified
      FROM users
      WHERE email = $1
      LIMIT 1
    `;

		const { rows } = await this.pool.query(query, [email]);
		return rows[0];
	}

	async meUserRepository(id) {
		const query = `
      SELECT id, name, email, roles
      FROM users
      WHERE id = $1
      LIMIT 1
    `;

		const { rows } = await this.pool.query(query, [id]);
		return rows[0];
	}

	async findByUserId(id) {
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
		clients: DB,
	): Promise<Pick<User, "id"> | undefined> {
		const query = `
      UPDATE users
      SET
        password = $2
      WHERE id = $1
	  RETURNING id
      `;

		const value = [userId, hashedPassword ?? null];
		const { rows } = await clients.query<Pick<User, "id">>(query, value);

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

		const { rows } = await this.pool.query(query, [email]);
		return rows[0];
	}
}

export default UserRepository;
