/**
 * Camada de API para Serviços
 * Backend DTOs: ServicoRequestDto {descricao, tempo, valor} / ServicoResponseDto {id, descricao, tempo, valor}
 */

import { apiCall } from './config';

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

export async function listarServicos(): Promise<ServicoResponse[]> {
  const resposta = await apiCall('/servico');
  if (!resposta.ok) throw new Error(`Erro ao listar serviços: ${resposta.status}`);
  return resposta.json();
}

export async function buscarServicoPorId(id: number): Promise<ServicoResponse> {
  const resposta = await apiCall(`/servico/${id}`);
  if (!resposta.ok) throw new Error(`Erro ao buscar serviço ${id}: ${resposta.status}`);
  return resposta.json();
}

export async function criarServico(dados: ServicoRequest): Promise<ServicoResponse> {
  const resposta = await apiCall('/servico', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error(`Erro ao criar serviço: ${resposta.status}`);
  return resposta.json();
}

export async function atualizarServico(
  id: number,
  dados: Partial<ServicoRequest>
): Promise<ServicoResponse> {
  const resposta = await apiCall(`/servico/${id}`, {
    method: 'PUT',
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error(`Erro ao atualizar serviço: ${resposta.status}`);
  return resposta.json();
}

export async function deletarServico(id: number): Promise<void> {
  const resposta = await apiCall(`/servico/${id}`, { method: 'DELETE' });
  if (!resposta.ok) throw new Error(`Erro ao deletar serviço: ${resposta.status}`);
}
