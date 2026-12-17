import { requisicao, LoginResponse, UsuarioResponse } from './config';

export interface RegistroRequest {
  nome: string;
  email: string;
  senha: string;
  telefone?: string;
}

/** POST /auth/register — toda conta criada pelo cadastro público é USER. */
export function registrar(dados: RegistroRequest): Promise<UsuarioResponse> {
  return requisicao<UsuarioResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

/** POST /auth/login — devolve token JWT, dados do usuário e perfil. */
export function autenticar(email: string, senha: string): Promise<LoginResponse> {
  return requisicao<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, senha }),
  });
}
