import { useState, useEffect } from 'react';
import TituloTextoPadrao from '../components/TituloTextoPadrao';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { mensagemDeErro } from '../api/config';
import {
  AgendamentoResponse,
  StatusAgendamento,
  listarAgenda,
  cancelarAgendamento,
  concluirAgendamento,
} from '../api/agendamento';
import './AgendamentosPage.css';

type FiltroStatus = 'TODOS' | StatusAgendamento;

function formatarDataHora(dataHora: string): string {
  const [data, hora] = dataHora.split('T');
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano} às ${hora.substring(0, 5)}`;
}

/** Agenda da barbearia: ADMIN vê todos os agendamentos; BARBEIRO vê só os dele (regra do back-end). */
function AgendamentosPage() {
  const { perfil } = useAuth();
  const { mostrarToast } = useToast();
  const isAdmin = perfil === 'ADMIN';

  const [agendamentos, setAgendamentos] = useState<AgendamentoResponse[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState(false);
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>('TODOS');
  const [filtroData, setFiltroData] = useState('');

  useEffect(() => {
    listarAgenda()
      .then(setAgendamentos)
      .catch(() => setErroCarregamento(true))
      .finally(() => setCarregando(false));
  }, []);

  async function alterarStatus(id: number, acao: 'cancelar' | 'concluir'): Promise<void> {
    try {
      const atualizado = acao === 'cancelar' ? await cancelarAgendamento(id) : await concluirAgendamento(id);
      setAgendamentos(prev => prev.map(a => a.id === id ? atualizado : a));
      mostrarToast(
        acao === 'cancelar' ? 'Agendamento cancelado.' : 'Atendimento marcado como concluído.',
        acao === 'cancelar' ? 'removido' : 'sucesso'
      );
    } catch (erro) {
      mostrarToast(mensagemDeErro(erro, 'Não foi possível atualizar o agendamento.'), 'erro');
    }
  }

  const agendamentosFiltrados = agendamentos.filter(a => {
    if (filtroStatus !== 'TODOS' && a.status !== filtroStatus) return false;
    if (filtroData && !a.dataHora.startsWith(filtroData)) return false;
    return true;
  });

  const contadores = {
    total: agendamentos.length,
    confirmados: agendamentos.filter(a => a.status === 'CONFIRMADO').length,
    cancelados: agendamentos.filter(a => a.status === 'CANCELADO').length,
  };

  if (carregando) {
    return (
      <main className="agendamentos-page">
        <div className="pagina-carregando">
          <i className="fa-solid fa-scissors fa-spin"></i>
          <p>Carregando agendamentos...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="agendamentos-page">
      <TituloTextoPadrao
        titulo={isAdmin ? 'Agenda da Barbearia' : 'Minha Agenda'}
        texto={isAdmin ? 'Todos os agendamentos da barbearia' : 'Agendamentos dos seus clientes'}
      />

      {/* Resumo */}
      <div className="agendamentos-resumo">
        <div className="agendamentos-resumo__card">
          <span className="agendamentos-resumo__numero">{contadores.total}</span>
          <span className="agendamentos-resumo__label">Total</span>
        </div>
        <div className="agendamentos-resumo__card agendamentos-resumo__card--ativo">
          <span className="agendamentos-resumo__numero">{contadores.confirmados}</span>
          <span className="agendamentos-resumo__label">Ativos</span>
        </div>
        <div className="agendamentos-resumo__card agendamentos-resumo__card--cancelado">
          <span className="agendamentos-resumo__numero">{contadores.cancelados}</span>
          <span className="agendamentos-resumo__label">Cancelados</span>
        </div>
      </div>

      {/* Filtros */}
      <div className="agendamentos-filtros">
        <div className="agendamentos-filtros__grupo">
          <label htmlFor="filtro-status">Status</label>
          <select
            id="filtro-status"
            value={filtroStatus}
            onChange={e => setFiltroStatus(e.target.value as FiltroStatus)}
          >
            <option value="TODOS">Todos</option>
            <option value="CONFIRMADO">Confirmado</option>
            <option value="CONCLUIDO">Concluído</option>
            <option value="CANCELADO">Cancelado</option>
          </select>
        </div>
        <div className="agendamentos-filtros__grupo">
          <label htmlFor="filtro-data">Data</label>
          <input
            id="filtro-data"
            type="date"
            value={filtroData}
            onChange={e => setFiltroData(e.target.value)}
          />
        </div>
        {filtroData && (
          <button className="agendamentos-filtros__limpar" onClick={() => setFiltroData('')}>
            <i className="fa-solid fa-xmark"></i> Limpar data
          </button>
        )}
      </div>

      {/* Lista */}
      {erroCarregamento ? (
        <div className="pagina-vazia">
          <i className="fa-solid fa-plug-circle-xmark"></i>
          <p>Não foi possível carregar a agenda. Tente novamente em instantes.</p>
        </div>
      ) : agendamentosFiltrados.length === 0 ? (
        <div className="pagina-vazia">
          <i className="fa-solid fa-calendar-xmark"></i>
          <p>Nenhum agendamento encontrado.</p>
        </div>
      ) : (
        <div className="agendamentos-lista">
          {agendamentosFiltrados.map(a => (
            <div
              key={a.id}
              className={`agendamento-item agendamento-item--${a.status.toLowerCase()}`}
            >
              <div className="agendamento-item__header">
                <span className="agendamento-item__id">#{a.id}</span>
                <span className={`agendamento-item__status agendamento-item__status--${a.status.toLowerCase()}`}>
                  {a.status === 'CONFIRMADO' && <><i className="fa-solid fa-circle-check"></i> Confirmado</>}
                  {a.status === 'CANCELADO'  && <><i className="fa-solid fa-circle-xmark"></i> Cancelado</>}
                  {a.status === 'CONCLUIDO'  && <><i className="fa-solid fa-flag-checkered"></i> Concluído</>}
                </span>
              </div>

              <div className="agendamento-item__corpo">
                <p><i className="fa-solid fa-user"></i> {a.cliente.nome}</p>
                <p><i className="fa-solid fa-user-tag"></i> {a.barbeiro.nome}</p>
                <p><i className="fa-solid fa-scissors"></i> {a.servico.descricao}</p>
                <p><i className="fa-solid fa-calendar-days"></i> {formatarDataHora(a.dataHora)}</p>
                {a.unidade && (
                  <p><i className="fa-solid fa-location-dot"></i> {a.unidade.nome}</p>
                )}
                {a.observacoes && (
                  <p><i className="fa-solid fa-comment"></i> {a.observacoes}</p>
                )}
              </div>

              {a.status === 'CONFIRMADO' && (
                <div className="agendamento-item__acoes">
                  <button className="agendamento-item__concluir" onClick={() => alterarStatus(a.id, 'concluir')}>
                    <i className="fa-solid fa-check"></i> Concluir
                  </button>
                  <button className="agendamento-item__cancelar" onClick={() => alterarStatus(a.id, 'cancelar')}>
                    Cancelar agendamento
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

export default AgendamentosPage;
