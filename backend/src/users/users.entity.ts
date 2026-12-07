export interface PublicUserData {
  id: number;
  name: string;
  email: string;
  created_at: Date;
}

export class User {
  constructor(
    private id: number,
    private name: string,
    private email: string,
    private password_hash: string,
    private created_at: Date,
  ) {}

  getId(): number { return this.id; }
  getEmail(): string { return this.email; }
  getPasswordHash(): string { return this.password_hash; }

  toPublicData(): PublicUserData {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      created_at: this.created_at,
    };
  }

  toJSON(): PublicUserData {
    return this.toPublicData();
  }
}
