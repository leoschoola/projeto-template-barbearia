import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import './BarberPage.css';
import './AgendarPage.css';
import TituloTextoPadrao from '../components/TituloTextoPadrao';
import Form, { AgendamentoData, Servico, BarbeiroOpcao, UnidadeOpcao } from '../components/Form';
import Cards from '../components/Cards';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { mensagemDeErro } from '../api/config';
import { listarServicos } from '../api/servico';
import { listarBarbeiros } from '../api/barbeiro';
import { listarUnidades } from '../api/unidade';
import {
  AgendamentoResponse,
  criarAgendamento,
  cancelarAgendamento,
  listarMeusAgendamentos,
  listarHorariosOcupados,
} from '../api/agendamento';

const formInicial: AgendamentoData = {
  unidade: '',
  servico: '',
  barbeiro: '',
  data: '',
  horario: '',
  observacoes: '',
};

const ROTULO_STATUS: Record<AgendamentoResponse['status'], string> = {
  CONFIRMADO: 'Confirmado',
  CANCELADO: 'Cancelado',
  CONCLUIDO: 'Concluído',
};

/** "2026-03-15T09:00:00" → { data: "15/03/2026", hora: "09:00" } */
function formatarDataHora(dataHora: string): { data: string; hora: string } {
  const [data, hora] = dataHora.split('T');
  const [ano, mes, dia] = data.split('-');
  return { data: `${dia}/${mes}/${ano}`, hora: hora.substring(0, 5) };
}

function AgendarPage() {
  const { nome } = useAuth();
  const { mostrarToast } = useToast();
  const location = useLocation();
  // Vindo de "Agendar com X" (barbeiros) ou "Agendar Aqui" (unidades), já pré-seleciona.
  const preSelecao = (location.state ?? {}) as { barbeiroId?: number; unidadeId?: number };

  const [aba, setAba] = useState<'agendar' | 'agendamentos'>('agendar');
  const [formData, setFormData] = useState<AgendamentoData>({
    ...formInicial,
    barbeiro: preSelecao.barbeiroId ? String(preSelecao.barbeiroId) : '',
    unidade: preSelecao.unidadeId ? String(preSelecao.unidadeId) : '',
  });
  const [agendamentos, setAgendamentos] = useState<AgendamentoResponse[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [barbeiros, setBarbeiros] = useState<BarbeiroOpcao[]>([]);
  const [unidades, setUnidades] = useState<UnidadeOpcao[]>([]);
  const [horariosOcupados, setHorariosOcupados] = useState<string[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  const carregarMeusAgendamentos = useCallback(() => {
    listarMeusAgendamentos()
      .then(setAgendamentos)
      .catch(() => mostrarToast('Não foi possível carregar seus agendamentos.', 'erro'));
  }, [mostrarToast]);

  // Opções do formulário + agendamentos da pessoa logada
  useEffect(() => {
    Promise.allSettled([listarServicos(), listarBarbeiros(), listarUnidades()])
      .then(([servicosResult, barbeirosResult, unidadesResult]) => {
        if (servicosResult.status === 'fulfilled') {
          setServicos(servicosResult.value.map(s => ({
            id: s.id,
            nome: s.descricao,
            preco: s.valor,
            duracao: s.tempo,
          })));
        }
        if (barbeirosResult.status === 'fulfilled') {
          setBarbeiros(barbeirosResult.value.map(b => ({ id: b.id, nome: b.nome })));
        }
        if (unidadesResult.status === 'fulfilled') {
          setUnidades(unidadesResult.value.map(u => ({ id: u.id, nome: u.nome })));
        }
        if ([servicosResult, barbeirosResult, unidadesResult].some(r => r.status === 'rejected')) {
          mostrarToast('Não foi possível carregar todas as opções de agendamento.', 'erro');
        }
      })
      .finally(() => setCarregando(false));

    carregarMeusAgendamentos();
  }, [carregarMeusAgendamentos, mostrarToast]);

  // Horários já ocupados quando barbeiro ou data mudam (rota pública, só horários)
  useEffect(() => {
    const barbeiroId = Number(formData.barbeiro);
    if (!barbeiroId || !formData.data) {
      setHorariosOcupados([]);
      return;
    }
    listarHorariosOcupados(barbeiroId, formData.data)
      .then(setHorariosOcupados)
      .catch(() => setHorariosOcupados([]));
  }, [formData.barbeiro, formData.data]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>): void {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
      // Trocar barbeiro ou data invalida o horário escolhido.
      ...(name === 'barbeiro' || name === 'data' ? { horario: '' } : {}),
    }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setEnviando(true);
    try {
      await criarAgendamento({
        barbeiroId: Number(formData.barbeiro),
        servicoId: Number(formData.servico),
        unidadeId: Number(formData.unidade) || undefined,
        dataHora: `${formData.data}T${formData.horario}:00`,
        observacoes: formData.observacoes || undefined,
      });
      mostrarToast('Agendamento confirmado com sucesso!');
      setFormData(formInicial);
      carregarMeusAgendamentos();
      setAba('agendamentos');
    } catch (erro) {
      mostrarToast(mensagemDeErro(erro, 'Não foi possível confirmar o agendamento.'), 'erro');
      // Se o horário foi ocupado por outra pessoa nesse meio tempo, atualiza a lista.
      if (formData.barbeiro && formData.data) {
        listarHorariosOcupados(Number(formData.barbeiro), formData.data)
          .then(setHorariosOcupados)
          .catch(() => {});
      }
    } finally {
      setEnviando(false);
    }
  }

  async function cancelar(id: number): Promise<void> {
    try {
      const atualizado = await cancelarAgendamento(id);
      setAgendamentos(prev => prev.map(a => a.id === id ? atualizado : a));
      mostrarToast('Agendamento cancelado.', 'removido');
    } catch (erro) {
      mostrarToast(mensagemDeErro(erro, 'Não foi possível cancelar o agendamento.'), 'erro');
    }
  }

  const confirmados = agendamentos.filter(a => a.status === 'CONFIRMADO').length;

  return (
    <main className="principal__barbeiro">
      <TituloTextoPadrao
        titulo="Agendar Horário"
        texto="Escolha o melhor horário e garanta seu atendimento"
      />

      <div className="agendar__tabs">
        <button
          className={`agendar__tab ${aba === 'agendar' ? 'agendar__tab--ativo' : ''}`}
          onClick={() => setAba('agendar')}
        >
          <i className="fa-solid fa-plus"></i> Novo Agendamento
        </button>
        <button
          className={`agendar__tab ${aba === 'agendamentos' ? 'agendar__tab--ativo' : ''}`}
          onClick={() => setAba('agendamentos')}
        >
          <i className="fa-solid fa-calendar-check"></i> Meus Agendamentos
          {confirmados > 0 && (
            <span className="agendar__tab-badge">{confirmados}</span>
          )}
        </button>
      </div>

      {aba === 'agendar' && (
        <>
          <Form
            formData={formData}
            onChange={handleChange}
            onSubmit={handleSubmit}
            onLimpar={() => setFormData(formInicial)}
            nomeCliente={nome}
            servicos={servicos}
            barbeiros={barbeiros}
            unidades={unidades}
            horariosOcupados={horariosOcupados}
            carregando={carregando}
            enviando={enviando}
          />
          <div className="agendar__cards-info">
            <Cards icon="fa-solid fa-calendar-check card-icone" tituloCard="Confirmação Imediata" descricaoCard="Seu horário fica reservado assim que você confirma" />
            <Cards icon="fa-solid fa-clock-rotate-left card-icone" tituloCard="Flexibilidade" descricaoCard="Cancele quando precisar pela aba Meus Agendamentos" />
            <Cards icon="fa-solid fa-user-tie card-icone" tituloCard="Atendimento Premium" descricaoCard="Barbeiros experientes e certificados à sua disposição" />
          </div>
        </>
      )}

      {aba === 'agendamentos' && (
        <div className="agendamentos__lista">
          {agendamentos.length === 0 ? (
            <div className="agendamentos__vazio">
              <i className="fa-solid fa-calendar-xmark"></i>
              <p>Nenhum agendamento encontrado.</p>
              <p>Agende seu horário na aba ao lado!</p>
            </div>
          ) : (
            agendamentos.map(a => {
              const { data, hora } = formatarDataHora(a.dataHora);
              const status = a.status.toLowerCase();
              return (
                <div
                  key={a.id}
                  className={`agendamento__card ${a.status === 'CANCELADO' ? 'agendamento__card--cancelado' : ''}`}
                >
                  <div className="agendamento__header">
                    <span className="agendamento__servico">{a.servico.descricao}</span>
                    <span className={`agendamento__status agendamento__status--${status}`}>
                      {ROTULO_STATUS[a.status]}
                    </span>
                  </div>

                  <div className="agendamento__info">
                    <span><i className="fa-solid fa-scissors"></i> {a.barbeiro.nome}</span>
                    <span><i className="fa-solid fa-calendar-days"></i> {data}</span>
                    <span><i className="fa-solid fa-clock"></i> {hora}</span>
                    {a.unidade && (
                      <span><i className="fa-solid fa-location-dot"></i> {a.unidade.nome}</span>
                    )}
                    <span><i className="fa-solid fa-money-bill"></i> R$ {a.servico.valor.toFixed(2).replace('.', ',')}</span>
                  </div>

                  {a.status === 'CONFIRMADO' && (
                    <button
                      className="agendamento__botao-cancelar"
                      onClick={() => cancelar(a.id)}
                    >
                      Cancelar agendamento
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </main>
  );
}

export default AgendarPage;
