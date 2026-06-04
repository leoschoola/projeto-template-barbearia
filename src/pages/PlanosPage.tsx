import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './BarberPage.css';
import TituloTextoPadrao from '../components/TituloTextoPadrao';
import PlansCard from '../components/Plans-card';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  listarPlanos,
  criarPlano,
  atualizarPlano,
  deletarPlano as deletarPlanoApi,
} from '../api/plano';

interface Plano {
  id: number;
  apiId?: number;
  icon: string;
  plano: string;
  subtitulo: string;
  valor: string;
  beneficios: string[];
}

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

const iconesPorOrdem = iconesDisponiveis.map(i => i.valor);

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
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modalAberto, setModalAberto] = useState<boolean>(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<NovoPlanoForm>(formVazio);
  const { perfil } = useAuth();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();
  const isAdmin = perfil === 'ADMIN';

  // Carrega planos da API
  useEffect(() => {
    listarPlanos()
      .then(dados => {
        const mapeados: Plano[] = dados.map((p, index) => ({
          id: p.id,
          apiId: p.id,
          icon: iconesPorOrdem[index % iconesPorOrdem.length],
          plano: p.nome,
          subtitulo: p.descricao || '',
          valor: formatarPreco(p.preco),
          beneficios: p.beneficios || [],
        }));
        setPlanos(mapeados);
      })
      .catch(() => {})
      .finally(() => setCarregando(false));
  }, []);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ): void {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  }

  function abrirEdicao(p: Plano): void {
    setForm({
      icon: p.icon,
      plano: p.plano,
      subtitulo: p.subtitulo,
      valor: p.valor,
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
    const beneficios = form.beneficiosTexto
      .split('\n')
      .map(b => b.trim())
      .filter(b => b.length > 0);

    if (editandoId !== null) {
      const plano = planos.find(p => p.id === editandoId);
      setPlanos(prev => prev.map(p => p.id === editandoId ? {
        ...p, icon: form.icon, plano: form.plano, subtitulo: form.subtitulo, valor: form.valor, beneficios,
      } : p));

      if (plano?.apiId) {
        try {
          await atualizarPlano(plano.apiId, {
            nome: form.plano,
            descricao: form.subtitulo,
            preco: parsearPreco(form.valor),
            beneficios,
          });
        } catch {
          // Atualização local já feita
        }
      }
      mostrarToast(`Plano "${form.plano}" atualizado com sucesso!`);
    } else {
      const novoId = Date.now();
      const novo: Plano = {
        id: novoId,
        icon: form.icon,
        plano: form.plano,
        subtitulo: form.subtitulo,
        valor: form.valor,
        beneficios,
      };
      setPlanos(prev => [...prev, novo]);

      try {
        const resp = await criarPlano({
          nome: form.plano,
          descricao: form.subtitulo,
          preco: parsearPreco(form.valor),
          beneficios,
          validade: 30,
        });
        setPlanos(prev =>
          prev.map(p => p.id === novoId ? { ...p, apiId: resp.id } : p)
        );
      } catch {
        // Mantém local
      }
      mostrarToast(`Plano "${form.plano}" adicionado com sucesso!`);
    }

    fecharModal();
  }

  async function deletarPlano(id: number, nome: string): Promise<void> {
    const plano = planos.find(p => p.id === id);
    setPlanos(prev => prev.filter(p => p.id !== id));
    mostrarToast(`Plano "${nome}" removido.`, 'removido');

    if (plano?.apiId) {
      try {
        await deletarPlanoApi(plano.apiId);
      } catch {
        // Remoção local já feita
      }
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

        <section className="planos__cards-container">
          {planos.map(p => (
            <PlansCard
              key={p.id}
              icon={p.icon}
              plano={p.plano}
              subtitulo={p.subtitulo}
              valor={p.valor}
              beneficios={p.beneficios}
              isAdmin={isAdmin}
              aoAssinar={() => navigate('/agendar')}
              aoEditar={() => abrirEdicao(p)}
              aoDeletar={() => deletarPlano(p.id, p.plano)}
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
              <input id="plano" type="text" name="plano" value={form.plano} onChange={handleChange} placeholder="Ex: Platina" required />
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
              <input id="subtitulo" type="text" name="subtitulo" value={form.subtitulo} onChange={handleChange} placeholder="Ex: Para clientes frequentes" required />
            </div>
            <div className="modal__campo">
              <label htmlFor="valor">Valor</label>
              <input id="valor" type="text" name="valor" value={form.valor} onChange={handleChange} placeholder="Ex: R$ 149/mês" required />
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
            <button type="submit" className="modal__botao-salvar">
              {editandoId !== null ? 'Salvar alterações' : 'Adicionar'}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

export default PlanosPage;
