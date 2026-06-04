import { useState, useEffect } from 'react';
import TituloTextoPadrao from '../components/TituloTextoPadrao';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { listarAgendamentos, cancelarAgendamentoApi, AgendamentoApiResponse } from '../api/agendamento';
import { listarBarbeiros } from '../api/barbeiro';
import { listarServicos } from '../api/servico';
import { listarUnidades } from '../api/unidade';
import { apiCall } from '../api/config';
import './AgendamentosPage.css';

async function buscarNomeCliente(id: number): Promise<string> {
  try {
    const resp = await apiCall(`/usuarios/${id}`);
    if (!resp.ok) return `Cliente #${id}`;
    const dados = await resp.json();
    return dados.nome || `Cliente #${id}`;
  } catch {
    return `Cliente #${id}`;
  }
}

type FiltroStatus = 'TODOS' | 'CONFIRMADO' | 'CANCELADO' | 'PENDENTE' | 'CONCLUIDO';

function formatarDataHora(dataHora: string): string {
  const [data, hora] = dataHora.split('T');
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano} às ${hora.substring(0, 5)}`;
}

function AgendamentosPage() {
  const { perfil } = useAuth();
  const { mostrarToast } = useToast();
  const isAdmin = perfil === 'ADMIN';

  const [agendamentos, setAgendamentos] = useState<AgendamentoApiResponse[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>('TODOS');
  const [filtroData, setFiltroData] = useState('');

  const [nomeBarbeiro, setNomeBarbeiro] = useState<Record<number, string>>({});
  const [nomeServico, setNomeServico] = useState<Record<number, string>>({});
  const [nomeUnidade, setNomeUnidade] = useState<Record<number, string>>({});
  const [nomeCliente, setNomeCliente] = useState<Record<number, string>>({});

  useEffect(() => {
    Promise.allSettled([
      listarAgendamentos(),
      listarBarbeiros(),
      listarServicos(),
      listarUnidades(),
    ]).then(async ([agResult, barbResult, servResult, unidResult]) => {
      if (barbResult.status === 'fulfilled') {
        const mapa: Record<number, string> = {};
        barbResult.value.forEach(b => { mapa[b.id] = b.nome; });
        setNomeBarbeiro(mapa);
      }
      if (servResult.status === 'fulfilled') {
        const mapa: Record<number, string> = {};
        servResult.value.forEach(s => { mapa[s.id] = s.descricao; });
        setNomeServico(mapa);
      }
      if (unidResult.status === 'fulfilled') {
        const mapa: Record<number, string> = {};
        unidResult.value.forEach(u => { mapa[u.id] = u.nome; });
        setNomeUnidade(mapa);
      }
      if (agResult.status === 'fulfilled') {
        const lista = agResult.value;
        setAgendamentos(lista);

        // Busca nomes dos clientes (IDs únicos)
        const idsUnicos = [...new Set(lista.map(a => a.clienteId))];
        const pares = await Promise.all(
          idsUnicos.map(async id => [id, await buscarNomeCliente(id)] as [number, string])
        );
        const mapa: Record<number, string> = {};
        pares.forEach(([id, nome]) => { mapa[id] = nome; });
        setNomeCliente(mapa);
      }
    }).finally(() => setCarregando(false));
  }, []);

  async function cancelar(id: number): Promise<void> {
    try {
      await cancelarAgendamentoApi(id);
      setAgendamentos(prev =>
        prev.map(a => a.id === id ? { ...a, status: 'CANCELADO' } : a)
      );
      mostrarToast('Agendamento cancelado.', 'removido');
    } catch {
      mostrarToast('Erro ao cancelar agendamento.', 'erro');
    }
  }

  const agendamentosFiltrados = agendamentos.filter(a => {
    if (filtroStatus !== 'TODOS' && a.status !== filtroStatus) return false;
    if (filtroData && !a.dataHora.startsWith(filtroData)) return false;
    return true;
  });

  const contadores = {
    total: agendamentos.length,
    confirmados: agendamentos.filter(a => a.status === 'CONFIRMADO' || a.status === 'PENDENTE').length,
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
            <option value="PENDENTE">Pendente</option>
            <option value="CANCELADO">Cancelado</option>
            <option value="CONCLUIDO">Concluído</option>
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
      {agendamentosFiltrados.length === 0 ? (
        <div className="pagina-vazia">
          <i className="fa-solid fa-calendar-xmark"></i>
          <p>Nenhum agendamento encontrado.</p>
        </div>
      ) : (
        <div className="agendamentos-lista">
          {[...agendamentosFiltrados]
            .sort((a, b) => b.dataHora.localeCompare(a.dataHora))
            .map(a => (
              <div
                key={a.id}
                className={`agendamento-item agendamento-item--${a.status.toLowerCase()}`}
              >
                <div className="agendamento-item__header">
                  <span className="agendamento-item__id">#{a.id}</span>
                  <span className={`agendamento-item__status agendamento-item__status--${a.status.toLowerCase()}`}>
                    {a.status === 'CONFIRMADO' && <><i className="fa-solid fa-circle-check"></i> Confirmado</>}
                    {a.status === 'PENDENTE'   && <><i className="fa-solid fa-clock"></i> Pendente</>}
                    {a.status === 'CANCELADO'  && <><i className="fa-solid fa-circle-xmark"></i> Cancelado</>}
                    {a.status === 'CONCLUIDO'  && <><i className="fa-solid fa-flag-checkered"></i> Concluído</>}
                  </span>
                </div>

                <div className="agendamento-item__corpo">
                  <p><i className="fa-solid fa-user"></i> {nomeCliente[a.clienteId] || `Cliente #${a.clienteId}`}</p>
                  <p><i className="fa-solid fa-user-tag"></i> {nomeBarbeiro[a.barbeiroId] || `Barbeiro #${a.barbeiroId}`}</p>
                  <p><i className="fa-solid fa-scissors"></i> {nomeServico[a.servicoId] || `Serviço #${a.servicoId}`}</p>
                  <p><i className="fa-solid fa-calendar-days"></i> {formatarDataHora(a.dataHora)}</p>
                  {a.unidadeId && (
                    <p><i className="fa-solid fa-location-dot"></i> {nomeUnidade[a.unidadeId] || `Unidade #${a.unidadeId}`}</p>
                  )}
                  {a.observacoes && (
                    <p><i className="fa-solid fa-comment"></i> {a.observacoes}</p>
                  )}
                </div>

                {isAdmin && (a.status === 'CONFIRMADO' || a.status === 'PENDENTE') && (
                  <button
                    className="agendamento-item__cancelar"
                    onClick={() => cancelar(a.id)}
                  >
                    Cancelar agendamento
                  </button>
                )}
              </div>
            ))}
        </div>
      )}
    </main>
  );
}

export default AgendamentosPage;
