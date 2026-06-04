import { apiCall } from './config';

export interface ProdutoRequest {
  nome: string;
  descricao?: string;
  preco: number;
  imagem?: string;
  estoque?: number;
}

export interface ProdutoResponse {
  id: number;
  nome: string;
  descricao?: string;
  preco: number;
  imagem?: string;
  estoque?: number;
}

export async function listarProdutos(): Promise<ProdutoResponse[]> {
  const resposta = await apiCall('/produtos');
  if (!resposta.ok) throw new Error(`Erro ao listar produtos: ${resposta.status}`);
  return resposta.json();
}

export async function criarProduto(dados: ProdutoRequest): Promise<ProdutoResponse> {
  const resposta = await apiCall('/produtos', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error(`Erro ao criar produto: ${resposta.status}`);
  return resposta.json();
}

export async function atualizarProduto(
  id: number,
  dados: Partial<ProdutoRequest>
): Promise<ProdutoResponse> {
  const resposta = await apiCall(`/produtos/${id}`, {
    method: 'PUT',
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error(`Erro ao atualizar produto: ${resposta.status}`);
  return resposta.json();
}

export async function deletarProduto(id: number): Promise<void> {
  const resposta = await apiCall(`/produtos/${id}`, { method: 'DELETE' });
  if (!resposta.ok) throw new Error(`Erro ao deletar produto: ${resposta.status}`);
}
