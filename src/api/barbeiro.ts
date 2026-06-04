import { apiCall } from './config';

export interface BarbeiroRequest {
  nome: string;
  especialidade: string;
  foto: string;
  curtidas: number;
  ativo: boolean;
}

export interface BarbeiroResponse {
  id: number;
  nome: string;
  especialidade: string;
  foto: string;
  curtidas: number;
  ativo: boolean;
}

export async function listarBarbeiros(): Promise<BarbeiroResponse[]> {
  const resposta = await apiCall('/barbeiros');
  if (!resposta.ok) throw new Error(`Erro ao listar barbeiros: ${resposta.status}`);
  return resposta.json();
}

export async function criarBarbeiro(dados: BarbeiroRequest): Promise<BarbeiroResponse> {
  const resposta = await apiCall('/barbeiros', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error(`Erro ao criar barbeiro: ${resposta.status}`);
  return resposta.json();
}

export async function atualizarBarbeiro(
  id: number,
  dados: Partial<BarbeiroRequest>
): Promise<BarbeiroResponse> {
  const resposta = await apiCall(`/barbeiros/${id}`, {
    method: 'PUT',
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error(`Erro ao atualizar barbeiro: ${resposta.status}`);
  return resposta.json();
}

export async function deletarBarbeiro(id: number): Promise<void> {
  const resposta = await apiCall(`/barbeiros/${id}`, { method: 'DELETE' });
  if (!resposta.ok) throw new Error(`Erro ao deletar barbeiro: ${resposta.status}`);
}
