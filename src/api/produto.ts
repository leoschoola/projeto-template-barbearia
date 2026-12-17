import { requisicao } from './config';

export interface ProdutoRequest {
  nome: string;
  descricao?: string;
  preco: number;
  imagemUrl?: string; // URL ou data URL (base64)
  estoque?: number;
}

export interface ProdutoResponse {
  id: number;
  nome: string;
  descricao?: string;
  preco: number;
  imagemUrl?: string;
  estoque?: number;
}

export function listarProdutos(): Promise<ProdutoResponse[]> {
  return requisicao<ProdutoResponse[]>('/produtos');
}

export function criarProduto(dados: ProdutoRequest): Promise<ProdutoResponse> {
  return requisicao<ProdutoResponse>('/produtos', { method: 'POST', body: JSON.stringify(dados) });
}

export function atualizarProduto(id: number, dados: ProdutoRequest): Promise<ProdutoResponse> {
  return requisicao<ProdutoResponse>(`/produtos/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}

export function deletarProduto(id: number): Promise<void> {
  return requisicao<void>(`/produtos/${id}`, { method: 'DELETE' });
}
