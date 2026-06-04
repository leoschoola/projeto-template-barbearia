import { apiCall } from './config';

export interface AgendamentoRequest {
  clienteId: number;
  barbeiroId: number;
  servicoId: number;
  unidadeId?: number;
  dataHora: string; // ISO: "2024-03-15T09:00:00"
  observacoes?: string;
}

export interface AgendamentoApiResponse {
  id: number;
  clienteId: number;
  barbeiroId: number;
  servicoId: number;
  unidadeId?: number;
  dataHora: string;
  status: 'CONFIRMADO' | 'CANCELADO' | 'CONCLUIDO' | 'PENDENTE';
  observacoes?: string;
}

export async function listarAgendamentos(
  clienteId?: number
): Promise<AgendamentoApiResponse[]> {
  const url = clienteId ? `/agendamentos?clienteId=${clienteId}` : '/agendamentos';
  const resposta = await apiCall(url);
  if (!resposta.ok) throw new Error(`Erro ao listar agendamentos: ${resposta.status}`);
  return resposta.json();
}

export async function criarAgendamento(
  dados: AgendamentoRequest
): Promise<AgendamentoApiResponse> {
  const resposta = await apiCall('/agendamentos', {
    method: 'POST',
    body: JSON.stringify(dados),
  });
  if (!resposta.ok) throw new Error(`Erro ao criar agendamento: ${resposta.status}`);
  return resposta.json();
}

export async function cancelarAgendamentoApi(
  id: number
): Promise<AgendamentoApiResponse> {
  const resposta = await apiCall(`/agendamentos/${id}/cancelar`, { method: 'PATCH' });
  if (!resposta.ok) throw new Error(`Erro ao cancelar agendamento: ${resposta.status}`);
  return resposta.json();
}
