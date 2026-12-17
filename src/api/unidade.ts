import { requisicao } from './config';

export interface UnidadeRequest {
  nome: string;
  endereco: string;
  telefone?: string;
  horarioFuncionamento?: string;
}

export interface UnidadeResponse {
  id: number;
  nome: string;
  endereco: string;
  telefone?: string;
  horarioFuncionamento?: string;
}

export function listarUnidades(): Promise<UnidadeResponse[]> {
  return requisicao<UnidadeResponse[]>('/unidades');
}

export function criarUnidade(dados: UnidadeRequest): Promise<UnidadeResponse> {
  return requisicao<UnidadeResponse>('/unidades', { method: 'POST', body: JSON.stringify(dados) });
}

export function atualizarUnidade(id: number, dados: UnidadeRequest): Promise<UnidadeResponse> {
  return requisicao<UnidadeResponse>(`/unidades/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}

export function deletarUnidade(id: number): Promise<void> {
  return requisicao<void>(`/unidades/${id}`, { method: 'DELETE' });
}
