import { apiCall } from './config';

export interface UnidadeRequest {
  nome: string;
  endereco?: string;
  telefone?: string;
  latitude?: number;
  longitude?: number;
  horarioAbertura?: string;
  horarioFechamento?: string;
}

export interface UnidadeResponse {
  id: number;
  nome: string;
  endereco?: string;
  telefone?: string;
  latitude?: number;
  longitude?: number;
  horarioAbertura?: string;
  horarioFechamento?: string;
}

export async function listarUnidades(): Promise<UnidadeResponse[]> {
  const resposta = await apiCall('/unidades');
  if (!resposta.ok) throw new Error(`Erro ao listar unidades: ${resposta.status}`);
  return resposta.json();
}

export async function criarUnidade(dados: UnidadeRequest): Promise<UnidadeResponse> {
  const resposta = await apiCall('/unidades', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error(`Erro ao criar unidade: ${resposta.status}`);
  return resposta.json();
}

export async function atualizarUnidade(
  id: number,
  dados: Partial<UnidadeRequest>
): Promise<UnidadeResponse> {
  const resposta = await apiCall(`/unidades/${id}`, {
    method: 'PUT',
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error(`Erro ao atualizar unidade: ${resposta.status}`);
  return resposta.json();
}

export async function deletarUnidade(id: number): Promise<void> {
  const resposta = await apiCall(`/unidades/${id}`, { method: 'DELETE' });
  if (!resposta.ok) throw new Error(`Erro ao deletar unidade: ${resposta.status}`);
}
