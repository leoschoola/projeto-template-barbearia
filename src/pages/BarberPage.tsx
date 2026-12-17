import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './BarberPage.css';
import TituloTextoPadrao from '../components/TituloTextoPadrao';
import BarberCard from '../components/Barber-card';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { mensagemDeErro } from '../api/config';
import { ACCEPT_IMAGEM, lerImagem } from '../utils/imagem';
import {
  BarbeiroResponse,
  listarBarbeiros,
  criarBarbeiro,
  atualizarBarbeiro,
  deletarBarbeiro,
  curtirBarbeiro,
  descurtirBarbeiro,
} from '../api/barbeiro';

interface NovoBarbeiroForm {
  nome: string;
  especialidade: string;
  experiencia: string;
  imagemUrl: string;
}

const formVazio: NovoBarbeiroForm = {
  nome: '',
  especialidade: '',
  experiencia: '',
  imagemUrl: '',
};

function BarberPage() {
  const [barbeiros, setBarbeiros] = useState<BarbeiroResponse[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [modalAberto, setModalAberto] = useState<boolean>(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<NovoBarbeiroForm>(formVazio);
  const [ordenarPorCurtidas, setOrdenarPorCurtidas] = useState<boolean>(false);
  const { perfil, isLogado } = useAuth();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();
  const isAdmin = perfil === 'ADMIN';

  useEffect(() => {
    listarBarbeiros()
      .then(setBarbeiros)
      .catch(() => setErroCarregamento(true))
      .finally(() => setCarregando(false));
  }, [isLogado]); // recarrega ao logar/deslogar para atualizar "curtido por mim"

  function handleChange(e: React.ChangeEvent<HTMLInputElement>): void {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  }

  function handleImagemChange(e: React.ChangeEvent<HTMLInputElement>): void {
    const file = e.target.files?.[0];
    if (!file) return;
    // Valida tipo e tamanho antes de ler: SVG e arquivos grandes são recusados aqui e no back-end.
    lerImagem(file)
      .then(dataUrl => setForm(prev => ({ ...prev, imagemUrl: dataUrl })))
      .catch((erro: Error) => {
        e.target.value = '';
        mostrarToast(erro.message, 'erro');
      });
  }

  function abrirEdicao(b: BarbeiroResponse): void {
    setForm({
      nome: b.nome,
      especialidade: b.especialidade ?? '',
      experiencia: b.experiencia ?? '',
      imagemUrl: b.fotoUrl ?? '',
    });
    setEditandoId(b.id);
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
      nome: form.nome,
      especialidade: form.especialidade,
      experiencia: form.experiencia,
      fotoUrl: form.imagemUrl || undefined,
    };

    setSalvando(true);
    try {
      if (editandoId !== null) {
        const atualizado = await atualizarBarbeiro(editandoId, dados);
        setBarbeiros(prev => prev.map(b => b.id === editandoId ? atualizado : b));
        mostrarToast(`Barbeiro "${atualizado.nome}" atualizado com sucesso!`);
      } else {
        const novo = await criarBarbeiro(dados);
        setBarbeiros(prev => [...prev, novo]);
        mostrarToast(`Barbeiro "${novo.nome}" adicionado com sucesso!`);
      }
      fecharModal();
    } catch (erro) {
      mostrarToast(mensagemDeErro(erro, 'Não foi possível salvar o barbeiro.'), 'erro');
    } finally {
      setSalvando(false);
    }
  }

  async function removerBarbeiro(b: BarbeiroResponse): Promise<void> {
    try {
      await deletarBarbeiro(b.id);
      setBarbeiros(prev => prev.filter(item => item.id !== b.id));
      mostrarToast(`Barbeiro "${b.nome}" removido.`, 'removido');
    } catch (erro) {
      mostrarToast(mensagemDeErro(erro, 'Não foi possível remover o barbeiro.'), 'erro');
    }
  }

  async function alternarCurtida(b: BarbeiroResponse): Promise<void> {
    if (!isLogado) {
      mostrarToast('Faça login para curtir um barbeiro.', 'erro');
      navigate('/login', { state: { from: { pathname: '/barbeiros' } } });
      return;
    }
    try {
      const atualizado = b.curtidoPorMim ? await descurtirBarbeiro(b.id) : await curtirBarbeiro(b.id);
      setBarbeiros(prev => prev.map(item => item.id === b.id ? atualizado : item));
      if (atualizado.curtidoPorMim) mostrarToast(`Você curtiu ${b.nome}!`);
    } catch (erro) {
      mostrarToast(mensagemDeErro(erro, 'Não foi possível registrar a curtida.'), 'erro');
    }
  }

  const barbeirosMostrados = ordenarPorCurtidas
    ? [...barbeiros].sort((a, b) => b.curtidas - a.curtidas)
    : barbeiros;

  if (carregando) {
    return (
      <main className="principal__barbeiro">
        <div className="pagina-carregando">
          <i className="fa-solid fa-scissors fa-spin"></i>
          <p>Carregando barbeiros...</p>
        </div>
      </main>
    );
  }

  return (
    <>
      <main className="principal__barbeiro">
        <TituloTextoPadrao
          titulo="Nossos Barbeiros"
          texto="Profissionais certificados e experientes prontos para cuidar do seu visual"
        />

        <div className="barbeiros__controles">
          {isAdmin && (
            <button className="admin__botao-adicionar" onClick={() => { setEditandoId(null); setModalAberto(true); }}>
              <i className="fa-solid fa-plus"></i> Adicionar Barbeiro
            </button>
          )}
          <button
            className={`barbeiros__ordenar ${ordenarPorCurtidas ? 'barbeiros__ordenar--ativo' : ''}`}
            onClick={() => setOrdenarPorCurtidas(prev => !prev)}
          >
            <i className="fa-solid fa-heart"></i>
            {ordenarPorCurtidas ? 'Ordem padrão' : 'Mais curtidos'}
          </button>
        </div>

        {erroCarregamento && (
          <div className="pagina-vazia">
            <i className="fa-solid fa-plug-circle-xmark"></i>
            <p>Não foi possível carregar os barbeiros. Tente novamente em instantes.</p>
          </div>
        )}

        <div className="barbeiros__cartoes">
          {barbeirosMostrados.map(b => (
            <BarberCard
              key={b.id}
              img={b.fotoUrl || 'barbeiros'}
              nome={b.nome}
              especialidade={b.especialidade ?? ''}
              experiencia={b.experiencia ?? ''}
              agendar={`Agendar com ${b.nome.split(' ')[0]}`}
              curtidas={b.curtidas}
              jaCurtiu={b.curtidoPorMim}
              isAdmin={isAdmin}
              aoAgendar={() => navigate('/agendar', { state: { barbeiroId: b.id } })}
              aoEditar={() => abrirEdicao(b)}
              aoDeletar={() => removerBarbeiro(b)}
              aoCurtir={() => alternarCurtida(b)}
            />
          ))}
        </div>
      </main>

      {modalAberto && (
        <Modal
          titulo={editandoId !== null ? 'Editar Barbeiro' : 'Adicionar Barbeiro'}
          onFechar={fecharModal}
        >
          <form className="modal__form" onSubmit={handleSalvar}>
            <div className="modal__campo">
              <label htmlFor="nome">Nome completo</label>
              <input id="nome" type="text" name="nome" value={form.nome} onChange={handleChange} placeholder="Ex: João Santos" maxLength={100} required />
            </div>
            <div className="modal__campo">
              <label htmlFor="especialidade">Especialidade</label>
              <input id="especialidade" type="text" name="especialidade" value={form.especialidade} onChange={handleChange} placeholder="Ex: Cortes Clássicos & Degradê" maxLength={100} required />
            </div>
            <div className="modal__campo">
              <label htmlFor="experiencia">Experiência</label>
              <input id="experiencia" type="text" name="experiencia" value={form.experiencia} onChange={handleChange} placeholder="Ex: 5 anos de experiência" maxLength={100} required />
            </div>
            <div className="modal__campo">
              <label htmlFor="imagem-barbeiro">Foto do barbeiro</label>
              <input id="imagem-barbeiro" type="file" accept={ACCEPT_IMAGEM} onChange={handleImagemChange} />
              {form.imagemUrl && (
                <img src={form.imagemUrl} alt="Prévia" className="modal__imagem-previa" />
              )}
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

export default BarberPage;
