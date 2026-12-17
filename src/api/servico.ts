/**
 * Camada de API para Serviços
 * Backend DTOs: ServicoRequestDTO {descricao, tempo, valor} / ServicoResponseDTO {id, descricao, tempo, valor}
 */
import { requisicao } from './config';

export interface ServicoRequest {
  descricao: string;
  tempo?: number; // em minutos
  valor: number;
}

export interface ServicoResponse {
  id: number;
  descricao: string;
  tempo?: number;
  valor: number;
}

export function listarServicos(): Promise<ServicoResponse[]> {
  return requisicao<ServicoResponse[]>('/servicos');
}

export function criarServico(dados: ServicoRequest): Promise<ServicoResponse> {
  return requisicao<ServicoResponse>('/servicos', { method: 'POST', body: JSON.stringify(dados) });
}

export function atualizarServico(id: number, dados: ServicoRequest): Promise<ServicoResponse> {
  return requisicao<ServicoResponse>(`/servicos/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}

export function deletarServico(id: number): Promise<void> {
  return requisicao<void>(`/servicos/${id}`, { method: 'DELETE' });
}
