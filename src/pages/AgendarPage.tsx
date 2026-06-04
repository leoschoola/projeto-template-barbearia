import { useState, useEffect } from 'react';
import './BarberPage.css';
import './AgendarPage.css';
import TituloTextoPadrao from '../components/TituloTextoPadrao';
import Form, { AgendamentoData, Servico, BarbeiroOpcao, UnidadeOpcao } from '../components/Form';
import Cards from '../components/Cards';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { listarServicos } from '../api/servico';
import { listarBarbeiros } from '../api/barbeiro';
import { listarUnidades } from '../api/unidade';
import { listarAgendamentos, criarAgendamento, cancelarAgendamentoApi } from '../api/agendamento';

interface Agendamento extends AgendamentoData {
  id: number;
  status: 'confirmado' | 'cancelado';
  apiId?: number; // ID do backend para cancelamento via API
}


const formInicial: AgendamentoData = {
  nome: '',
  telefone: '',
  email: '',
  unidade: '',
  servico: '',
  barbeiro: '',
  data: '',
  horario: '',
  observacoes: '',
};

function formatarData(data: string): string {
  if (!data) return '—';
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}`;
}

function formatarHorario(horario: string): string {
  if (!horario) return '—';
  if (horario.includes(':')) return horario;
  if (horario.length === 4) return `${horario.slice(0, 2)}:${horario.slice(2)}`;
  return horario;
}

function AgendarPage() {
  const { isLogado, nome, email, userId } = useAuth();
  const [aba, setAba] = useState<'agendar' | 'agendamentos'>('agendar');
  const [formData, setFormData] = useState<AgendamentoData>(formInicial);
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>(() => {
    const saved = localStorage.getItem('fahcortes_agendamentos');
    return saved ? JSON.parse(saved) : [];
  });
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [barbeiros, setBarbeiros] = useState<BarbeiroOpcao[]>([]);
  const [unidades, setUnidades] = useState<UnidadeOpcao[]>([]);
  const [horariosOcupados, setHorariosOcupados] = useState<string[]>([]);
  const [carregando, setCarregando] = useState(false);
  const { mostrarToast } = useToast();

  // Pré-preenche nome e e-mail quando logado
  useEffect(() => {
    if (isLogado) {
      setFormData(prev => ({
        ...prev,
        nome:  prev.nome  || nome  || '',
        email: prev.email || email || '',
      }));
    }
  }, [isLogado, nome, email]);

  // Carrega dados para o formulário da API
  useEffect(() => {
    setCarregando(true);

    Promise.allSettled([
      listarServicos(),
      listarBarbeiros(),
      listarUnidades(),
    ]).then(([servicosResult, barbeirosResult, unidadesResult]) => {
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
    }).finally(() => setCarregando(false));
  }, []);

  // Verifica horários já ocupados quando barbeiro ou data mudam
  useEffect(() => {
    const barbeiroId = Number(formData.barbeiro);
    if (!barbeiroId || !formData.data) {
      setHorariosOcupados([]);
      return;
    }
    listarAgendamentos().then(todos => {
      const ocupados = todos
        .filter(a =>
          a.barbeiroId === barbeiroId &&
          a.status !== 'CANCELADO' &&
          a.dataHora.startsWith(formData.data)
        )
        .map(a => a.dataHora.substring(11, 16)); // "2025-06-04T09:00:00" → "09:00"
      setHorariosOcupados(ocupados);
    }).catch(() => setHorariosOcupados([]));
  }, [formData.barbeiro, formData.data]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>): void {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();

    const novo: Agendamento = {
      ...formData,
      id: Date.now(),
      status: 'confirmado',
    };

    // Tenta enviar para o backend se o usuário está logado
    if (isLogado && userId) {
      const barbeiroId = Number(formData.barbeiro);
      const servicoId = Number(formData.servico);
      const unidadeId = Number(formData.unidade) || undefined;

      if (barbeiroId > 0 && servicoId > 0) {
        try {
          const horarioFormatado = formData.horario.includes(':')
            ? formData.horario
            : formData.horario.length === 4
            ? `${formData.horario.slice(0, 2)}:${formData.horario.slice(2)}`
            : formData.horario;

          const dataHora = `${formData.data}T${horarioFormatado}:00`;
          const resp = await criarAgendamento({
            clienteId: userId,
            barbeiroId,
            servicoId,
            unidadeId,
            dataHora,
            observacoes: formData.observacoes || undefined,
          });
          novo.apiId = resp.id;
        } catch (err) {
          console.error('Erro ao salvar agendamento na API:', err);
          // Continua com salvamento local
        }
      }
    }

    const atualizados = [...agendamentos, novo];
    setAgendamentos(atualizados);
    localStorage.setItem('fahcortes_agendamentos', JSON.stringify(atualizados));
    setFormData({
      ...formInicial,
      nome:  isLogado ? (nome  || '') : '',
      email: isLogado ? (email || '') : '',
    });
    mostrarToast('Agendamento confirmado com sucesso!');
    setAba('agendamentos');
  }

  async function cancelarAgendamento(id: number): Promise<void> {
    const agendamento = agendamentos.find(a => a.id === id);

    if (agendamento?.apiId) {
      try {
        await cancelarAgendamentoApi(agendamento.apiId);
      } catch (err) {
        console.error('Erro ao cancelar agendamento na API:', err);
      }
    }

    const atualizados = agendamentos.map(a =>
      a.id === id ? { ...a, status: 'cancelado' as const } : a
    );
    setAgendamentos(atualizados);
    localStorage.setItem('fahcortes_agendamentos', JSON.stringify(atualizados));
    mostrarToast('Agendamento cancelado.', 'removido');
  }

  function resolverServico(valor: string): string {
    const s = servicos.find(sv => String(sv.id) === valor);
    return s?.nome || 'Serviço';
  }

  function resolverBarbeiro(valor: string): string {
    const b = barbeiros.find(br => String(br.id) === valor);
    return b?.nome || 'Barbeiro';
  }

  function resolverUnidade(valor: string): string {
    const u = unidades.find(un => String(un.id) === valor);
    return u?.nome || 'Unidade';
  }

  const confirmados = agendamentos.filter(a => a.status === 'confirmado').length;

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
            servicos={servicos}
            barbeiros={barbeiros}
            unidades={unidades}
            horariosOcupados={horariosOcupados}
            carregando={carregando}
          />
          <div className="agendar__cards-info">
            <Cards icon="fa-solid fa-calendar-check card-icone" tituloCard="Confirmação Imediata" descricaoCard="Receba confirmação por e-mail e SMS instantaneamente" />
            <Cards icon="fa-solid fa-clock-rotate-left card-icone" tituloCard="Flexibilidade" descricaoCard="Remarque ou cancele com até 2h de antecedência" />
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
            [...agendamentos].reverse().map(a => (
              <div
                key={a.id}
                className={`agendamento__card ${a.status === 'cancelado' ? 'agendamento__card--cancelado' : ''}`}
              >
                <div className="agendamento__header">
                  <span className="agendamento__servico">
                    {resolverServico(a.servico)}
                  </span>
                  <span className={`agendamento__status agendamento__status--${a.status}`}>
                    {a.status === 'confirmado' ? 'Confirmado' : 'Cancelado'}
                  </span>
                </div>

                <div className="agendamento__info">
                  {a.barbeiro && (
                    <span><i className="fa-solid fa-scissors"></i> {resolverBarbeiro(a.barbeiro)}</span>
                  )}
                  <span><i className="fa-solid fa-calendar-days"></i> {formatarData(a.data)}</span>
                  <span><i className="fa-solid fa-clock"></i> {formatarHorario(a.horario)}</span>
                  {a.unidade && (
                    <span><i className="fa-solid fa-location-dot"></i> {resolverUnidade(a.unidade)}</span>
                  )}
                  {a.nome && (
                    <span><i className="fa-solid fa-user"></i> {a.nome}</span>
                  )}
                </div>

                {a.status === 'confirmado' && (
                  <button
                    className="agendamento__botao-cancelar"
                    onClick={() => cancelarAgendamento(a.id)}
                  >
                    Cancelar agendamento
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </main>
  );
}

export default AgendarPage;
