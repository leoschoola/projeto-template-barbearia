import { requisicao } from './config';
import { ServicoResponse } from './servico';

export type StatusAgendamento = 'CONFIRMADO' | 'CANCELADO' | 'CONCLUIDO';

/** O cliente não vai no corpo: o back-end usa a pessoa dona do token. */
export interface AgendamentoRequest {
  barbeiroId: number;
  servicoId: number;
  unidadeId?: number;
  dataHora: string; // ISO: "2026-03-15T09:00:00"
  observacoes?: string;
}

export interface Resumo {
  id: number;
  nome: string;
}

export interface AgendamentoResponse {
  id: number;
  cliente: Resumo;
  barbeiro: Resumo;
  servico: ServicoResponse;
  unidade?: Resumo | null;
  dataHora: string;
  status: StatusAgendamento;
  observacoes?: string;
  criadoEm?: string;
}

export function criarAgendamento(dados: AgendamentoRequest): Promise<AgendamentoResponse> {
  return requisicao<AgendamentoResponse>('/agendamentos', { method: 'POST', body: JSON.stringify(dados) });
}

/** Agendamentos da pessoa autenticada. */
export function listarMeusAgendamentos(): Promise<AgendamentoResponse[]> {
  return requisicao<AgendamentoResponse[]>('/agendamentos/me');
}

/** Agenda da barbearia: ADMIN vê todos; BARBEIRO vê os seus. */
export function listarAgenda(filtros: { status?: StatusAgendamento; data?: string } = {}): Promise<AgendamentoResponse[]> {
  const params = new URLSearchParams();
  if (filtros.status) params.set('status', filtros.status);
  if (filtros.data) params.set('data', filtros.data);
  const query = params.toString();
  return requisicao<AgendamentoResponse[]>(`/agendamentos${query ? `?${query}` : ''}`);
}

/** Horários (HH:mm) já reservados de um barbeiro em uma data (YYYY-MM-DD). */
export function listarHorariosOcupados(barbeiroId: number, data: string): Promise<string[]> {
  const params = new URLSearchParams({ barbeiroId: String(barbeiroId), data });
  return requisicao<string[]>(`/agendamentos/horarios-ocupados?${params}`);
}

export function cancelarAgendamento(id: number): Promise<AgendamentoResponse> {
  return requisicao<AgendamentoResponse>(`/agendamentos/${id}/cancelar`, { method: 'PATCH' });
}

export function concluirAgendamento(id: number): Promise<AgendamentoResponse> {
  return requisicao<AgendamentoResponse>(`/agendamentos/${id}/concluir`, { method: 'PATCH' });
}
