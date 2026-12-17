import { requisicao } from './config';

export interface BarbeiroRequest {
  nome: string;
  especialidade?: string;
  experiencia?: string;
  fotoUrl?: string; // URL ou data URL (base64)
}

export interface BarbeiroResponse {
  id: number;
  nome: string;
  especialidade?: string;
  experiencia?: string;
  fotoUrl?: string;
  curtidas: number;
  curtidoPorMim: boolean;
}

export function listarBarbeiros(): Promise<BarbeiroResponse[]> {
  return requisicao<BarbeiroResponse[]>('/barbeiros');
}

export function criarBarbeiro(dados: BarbeiroRequest): Promise<BarbeiroResponse> {
  return requisicao<BarbeiroResponse>('/barbeiros', { method: 'POST', body: JSON.stringify(dados) });
}

export function atualizarBarbeiro(id: number, dados: BarbeiroRequest): Promise<BarbeiroResponse> {
  return requisicao<BarbeiroResponse>(`/barbeiros/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}

export function deletarBarbeiro(id: number): Promise<void> {
  return requisicao<void>(`/barbeiros/${id}`, { method: 'DELETE' });
}

export function curtirBarbeiro(id: number): Promise<BarbeiroResponse> {
  return requisicao<BarbeiroResponse>(`/barbeiros/${id}/curtir`, { method: 'POST' });
}

export function descurtirBarbeiro(id: number): Promise<BarbeiroResponse> {
  return requisicao<BarbeiroResponse>(`/barbeiros/${id}/curtir`, { method: 'DELETE' });
}
