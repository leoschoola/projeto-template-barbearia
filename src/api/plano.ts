import { requisicao } from './config';

export interface PlanoRequest {
  nome: string;
  subtitulo?: string;
  preco: number;
  icone?: string; // classe do Font Awesome, ex.: fa-crown
  beneficios: string[];
}

export interface PlanoResponse {
  id: number;
  nome: string;
  subtitulo?: string;
  preco: number;
  icone?: string;
  beneficios: string[];
}

export function listarPlanos(): Promise<PlanoResponse[]> {
  return requisicao<PlanoResponse[]>('/planos');
}

export function criarPlano(dados: PlanoRequest): Promise<PlanoResponse> {
  return requisicao<PlanoResponse>('/planos', { method: 'POST', body: JSON.stringify(dados) });
}

export function atualizarPlano(id: number, dados: PlanoRequest): Promise<PlanoResponse> {
  return requisicao<PlanoResponse>(`/planos/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}

export function deletarPlano(id: number): Promise<void> {
  return requisicao<void>(`/planos/${id}`, { method: 'DELETE' });
}
