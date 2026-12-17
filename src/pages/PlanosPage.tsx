import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './BarberPage.css';
import TituloTextoPadrao from '../components/TituloTextoPadrao';
import PlansCard from '../components/Plans-card';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { mensagemDeErro } from '../api/config';
import {
  PlanoResponse,
  listarPlanos,
  criarPlano,
  atualizarPlano,
  deletarPlano,
} from '../api/plano';

interface NovoPlanoForm {
  icon: string;
  plano: string;
  subtitulo: string;
  valor: string;
  beneficiosTexto: string;
}

const iconesDisponiveis = [
  { valor: 'fa-bolt',    label: 'Raio'      },
  { valor: 'fa-star',   label: 'Estrela'   },
  { valor: 'fa-crown',  label: 'Coroa'     },
  { valor: 'fa-gem',    label: 'Diamante'  },
  { valor: 'fa-trophy', label: 'Troféu'    },
];

const formVazio: NovoPlanoForm = {
  icon: 'fa-bolt',
  plano: '',
  subtitulo: '',
  valor: '',
  beneficiosTexto: '',
};

function parsearPreco(valor: string): number {
  const clean = valor.replace(/[^0-9,.]/g, '').replace(',', '.');
  return parseFloat(clean) || 0;
}

function formatarPreco(preco: number): string {
  return `R$ ${preco.toFixed(2).replace('.', ',')}/mês`;
}

function PlanosPage() {
  const [planos, setPlanos] = useState<PlanoResponse[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [modalAberto, setModalAberto] = useState<boolean>(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<NovoPlanoForm>(formVazio);
  const { perfil } = useAuth();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();
  const isAdmin = perfil === 'ADMIN';

  useEffect(() => {
    listarPlanos()
      .then(setPlanos)
      .catch(() => setErroCarregamento(true))
      .finally(() => setCarregando(false));
  }, []);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ): void {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  }

  function abrirEdicao(p: PlanoResponse): void {
    setForm({
      icon: p.icone || 'fa-bolt',
      plano: p.nome,
      subtitulo: p.subtitulo ?? '',
      valor: p.preco.toFixed(2).replace('.', ','),
      beneficiosTexto: p.beneficios.join('\n'),
    });
    setEditandoId(p.id);
    setModalAberto(true);
  }

  function fecharModal(): void {
    setModalAberto(false);
    setForm(formVazio);
    setEditandoId(null);
  }

  async function handleSalvar(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const dados = {
      nome: form.plano,
      subtitulo: form.subtitulo,
      preco: parsearPreco(form.valor),
      icone: form.icon,
      beneficios: form.beneficiosTexto
        .split('\n')
        .map(b => b.trim())
        .filter(b => b.length > 0),
    };

    setSalvando(true);
    try {
      if (editandoId !== null) {
        const atualizado = await atualizarPlano(editandoId, dados);
        setPlanos(prev => prev.map(p => p.id === editandoId ? atualizado : p));
        mostrarToast(`Plano "${atualizado.nome}" atualizado com sucesso!`);
      } else {
        const novo = await criarPlano(dados);
        setPlanos(prev => [...prev, novo]);
        mostrarToast(`Plano "${novo.nome}" adicionado com sucesso!`);
      }
      fecharModal();
    } catch (erro) {
      mostrarToast(mensagemDeErro(erro, 'Não foi possível salvar o plano.'), 'erro');
    } finally {
      setSalvando(false);
    }
  }

  async function removerPlano(p: PlanoResponse): Promise<void> {
    try {
      await deletarPlano(p.id);
      setPlanos(prev => prev.filter(item => item.id !== p.id));
      mostrarToast(`Plano "${p.nome}" removido.`, 'removido');
    } catch (erro) {
      mostrarToast(mensagemDeErro(erro, 'Não foi possível remover o plano.'), 'erro');
    }
  }

  if (carregando) {
    return (
      <main className="principal__planos">
        <div className="pagina-carregando">
          <i className="fa-solid fa-scissors fa-spin"></i>
          <p>Carregando planos...</p>
        </div>
      </main>
    );
  }

  return (
    <>
      <main className="principal__planos">
        <TituloTextoPadrao
          titulo="Planos Fidelidade"
          texto="Economize e aproveite benefícios exclusivos com nossos planos mensais"
        />

        {isAdmin && (
          <div className="admin__adicionar">
            <button className="admin__botao-adicionar" onClick={() => { setEditandoId(null); setModalAberto(true); }}>
              <i className="fa-solid fa-plus"></i> Adicionar Plano
            </button>
          </div>
        )}

        {erroCarregamento && (
          <div className="pagina-vazia">
            <i className="fa-solid fa-plug-circle-xmark"></i>
            <p>Não foi possível carregar os planos. Tente novamente em instantes.</p>
          </div>
        )}

        <section className="planos__cards-container">
          {planos.map(p => (
            <PlansCard
              key={p.id}
              icon={p.icone || 'fa-bolt'}
              plano={p.nome}
              subtitulo={p.subtitulo ?? ''}
              valor={formatarPreco(p.preco)}
              beneficios={p.beneficios}
              isAdmin={isAdmin}
              aoAssinar={() => navigate('/agendar')}
              aoEditar={() => abrirEdicao(p)}
              aoDeletar={() => removerPlano(p)}
            />
          ))}
        </section>
      </main>

      {modalAberto && (
        <Modal
          titulo={editandoId !== null ? 'Editar Plano' : 'Adicionar Plano'}
          onFechar={fecharModal}
        >
          <form className="modal__form" onSubmit={handleSalvar}>
            <div className="modal__campo">
              <label htmlFor="plano">Nome do plano</label>
              <input id="plano" type="text" name="plano" value={form.plano} onChange={handleChange} placeholder="Ex: Platina" maxLength={100} required />
            </div>
            <div className="modal__campo">
              <label htmlFor="icon">Ícone</label>
              <select id="icon" name="icon" value={form.icon} onChange={handleChange}>
                {iconesDisponiveis.map(ic => (
                  <option key={ic.valor} value={ic.valor}>{ic.label}</option>
                ))}
              </select>
            </div>
            <div className="modal__campo">
              <label htmlFor="subtitulo">Subtítulo</label>
              <input id="subtitulo" type="text" name="subtitulo" value={form.subtitulo} onChange={handleChange} placeholder="Ex: Para clientes frequentes" maxLength={150} required />
            </div>
            <div className="modal__campo">
              <label htmlFor="valor">Valor mensal (R$)</label>
              <input id="valor" type="text" inputMode="decimal" name="valor" value={form.valor} onChange={handleChange} placeholder="Ex: 149,90" required />
            </div>
            <div className="modal__campo">
              <label htmlFor="beneficiosTexto">Benefícios (um por linha)</label>
              <textarea
                id="beneficiosTexto"
                name="beneficiosTexto"
                value={form.beneficiosTexto}
                onChange={handleChange}
                placeholder={'3 cortes por mês\n12% desconto em produtos\nAgendamento prioritário'}
                required
              />
              <span className="modal__dica">Digite cada benefício em uma linha separada</span>
            </div>
            <button type="submit" className="modal__botao-salvar" disabled={salvando}>
              {salvando ? 'Salvando...' : editandoId !== null ? 'Salvar alterações' : 'Adicionar'}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

export default PlanosPage;
