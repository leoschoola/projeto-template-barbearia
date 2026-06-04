import { apiCall } from './config';

export interface PlanoRequest {
  nome: string;
  descricao?: string;
  preco: number;
  beneficios: string[];
  validade?: number;
}

export interface PlanoResponse {
  id: number;
  nome: string;
  descricao?: string;
  preco: number;
  beneficios: string[];
  validade?: number;
}

export async function listarPlanos(): Promise<PlanoResponse[]> {
  const resposta = await apiCall('/planos');
  if (!resposta.ok) throw new Error(`Erro ao listar planos: ${resposta.status}`);
  return resposta.json();
}

export async function criarPlano(dados: PlanoRequest): Promise<PlanoResponse> {
  const resposta = await apiCall('/planos', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error(`Erro ao criar plano: ${resposta.status}`);
  return resposta.json();
}

export async function atualizarPlano(
  id: number,
  dados: Partial<PlanoRequest>
): Promise<PlanoResponse> {
  const resposta = await apiCall(`/planos/${id}`, {
    method: 'PUT',
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error(`Erro ao atualizar plano: ${resposta.status}`);
  return resposta.json();
}

export async function deletarPlano(id: number): Promise<void> {
  const resposta = await apiCall(`/planos/${id}`, { method: 'DELETE' });
  if (!resposta.ok) throw new Error(`Erro ao deletar plano: ${resposta.status}`);
}
