export interface UserLoginProps {
  usuario: string,
  senha: string
}

export type UserAuthenticatedProps = {
  accessToken: string;
  expiresIn: number;
  tokenType: string;
  refreshToken: string;
  usuario: string;
  generateAt: string;
}