export interface PublicUser {
  id: number
  name: string
  email: string
  created_at: string
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  name: string
  email: string
  password: string
}

export interface LoginResponse {
  token: string
  user: PublicUser
}
