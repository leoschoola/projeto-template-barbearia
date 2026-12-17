/**
 * Configuração centralizada para chamadas à API
 * - Adiciona Authorization header automaticamente
 * - Gerencia base URL conforme ambiente
 * - Em modo demonstração (REACT_APP_USE_MOCK=true) responde com o servidor mock,
 *   no mesmo formato da API Spring — as páginas não sabem a diferença.
 */
import { responderMock } from './mock/servidor';

const API_BASE_URL =
  process.env.REACT_APP_API_URL || 'http://localhost:8080';

/** true quando o site roda com dados de demonstração, sem back-end. */
export const USAR_MOCK = process.env.REACT_APP_USE_MOCK === 'true';

export { API_BASE_URL };

/** Callback registrado pelo AuthContext para auto-logout em 401. */
let logoutCallback: (() => void) | null = null;

export function registrarLogout(fn: () => void): void {
  logoutCallback = fn;
}

export interface ApiCallOptions extends RequestInit {
  token?: string;
}

/**
 * Wrapper para fetch que adiciona:
 * - Authorization header (se houver token no localStorage)
 * - Content-Type: application/json
 */
export async function apiCall(
  endpoint: string,
  options?: ApiCallOptions
): Promise<Response> {
  const token = options?.token || localStorage.getItem('fahcortes_token');

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = USAR_MOCK
    ? await responderMock(endpoint, { ...options, headers })
    : await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });

  // Auto-logout se token rejeitado pelo backend (ignora a rota de login)
  if (response.status === 401 && headers['Authorization'] && logoutCallback) {
    logoutCallback();
  }

  return response;
}

/** Erro de API com a mensagem enviada pelo back-end (ErrorResponse.mensagem). */
export class ErroApi extends Error {
  constructor(public status: number, mensagem: string) {
    super(mensagem);
    this.name = 'ErroApi';
  }
}

/**
 * Faz a chamada e devolve o JSON já tipado. Em erro, lança ErroApi com a
 * mensagem do back-end (ex.: "o barbeiro já tem um agendamento neste horário").
 */
export async function requisicao<T>(endpoint: string, options?: ApiCallOptions): Promise<T> {
  let resposta: Response;
  try {
    resposta = await apiCall(endpoint, options);
  } catch {
    throw new ErroApi(0, 'Não foi possível conectar ao servidor. Tente novamente em instantes.');
  }

  if (!resposta.ok) {
    let mensagem = `Erro ${resposta.status}`;
    try {
      const corpo = await resposta.json();
      if (corpo?.mensagem) mensagem = corpo.mensagem;
    } catch {
      // corpo vazio ou não-JSON: mantém a mensagem genérica
    }
    throw new ErroApi(resposta.status, mensagem);
  }

  if (resposta.status === 204) {
    return undefined as T;
  }
  return resposta.json() as Promise<T>;
}

/** Mensagem amigável para mostrar em toast a partir de qualquer erro. */
export function mensagemDeErro(erro: unknown, padrao = 'Algo deu errado. Tente novamente.'): string {
  if (erro instanceof ErroApi) {
    const mensagem = erro.message;
    return mensagem.charAt(0).toUpperCase() + mensagem.slice(1);
  }
  return padrao;
}

export type Perfil = 'ADMIN' | 'USER' | 'BARBEIRO';

export interface UsuarioResponse {
  id: number;
  nome: string;
  email: string;
  telefone?: string;
  role: Perfil;
}

/** Resposta de POST /auth/login. */
export interface LoginResponse {
  token: string;
  usuario: UsuarioResponse;
  role: Perfil;
}
