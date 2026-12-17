import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './BarberPage.css';
import TituloTextoPadrao from '../components/TituloTextoPadrao';
import Local from '../components/Local';
import Search from '../components/Search';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { mascaraTelefone, validarTelefone } from '../utils/validacoes';
import { mensagemDeErro } from '../api/config';
import {
  UnidadeResponse,
  listarUnidades,
  criarUnidade,
  atualizarUnidade,
  deletarUnidade,
} from '../api/unidade';

interface NovaUnidadeForm {
  nome: string;
  endereco: string;
  telefone: string;
  horarioFuncionamento: string;
}

const formVazio: NovaUnidadeForm = {
  nome: '',
  endereco: '',
  telefone: '',
  horarioFuncionamento: '',
};

function gerarUrlMapa(endereco: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(endereco)}&output=embed&hl=pt-BR&z=15`;
}

function UnidadesPage() {
  const [unidades, setUnidades] = useState<UnidadeResponse[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [modalAberto, setModalAberto] = useState<boolean>(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<NovaUnidadeForm>(formVazio);
  const [errosCampos, setErrosCampos] = useState<{ telefone?: string }>({});
  const { perfil } = useAuth();
  const { mostrarToast } = useToast();
  const navigate = useNavigate();
  const isAdmin = perfil === 'ADMIN';

  useEffect(() => {
    listarUnidades()
      .then(setUnidades)
      .catch(() => setErroCarregamento(true))
      .finally(() => setCarregando(false));
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>): void {
    const { name, value } = e.target;
    if (name === 'telefone') {
      if (errosCampos.telefone) setErrosCampos(prev => ({ ...prev, telefone: '' }));
      setForm(prev => ({ ...prev, telefone: mascaraTelefone(value) }));
    } else {
      setForm(prev => ({ ...prev, [name]: value }));
    }
  }

  function abrirEdicao(u: UnidadeResponse): void {
    setForm({
      nome: u.nome,
      endereco: u.endereco,
      telefone: u.telefone ?? '',
      horarioFuncionamento: u.horarioFuncionamento ?? '',
    });
    setEditandoId(u.id);
    setModalAberto(true);
  }

  function fecharModal(): void {
    setModalAberto(false);
    setForm(formVazio);
    setErrosCampos({});
    setEditandoId(null);
  }

  async function handleSalvar(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();

    if (!validarTelefone(form.telefone)) {
      setErrosCampos({ telefone: 'Informe o telefone no formato (XX) XXXX-XXXX ou (XX) XXXXX-XXXX.' });
      return;
    }

    setSalvando(true);
    try {
      if (editandoId !== null) {
        const atualizada = await atualizarUnidade(editandoId, form);
        setUnidades(prev => prev.map(u => u.id === editandoId ? atualizada : u));
        mostrarToast(`Unidade "${atualizada.nome}" atualizada com sucesso!`);
      } else {
        const nova = await criarUnidade(form);
        setUnidades(prev => [...prev, nova]);
        mostrarToast(`Unidade "${nova.nome}" adicionada com sucesso!`);
      }
      fecharModal();
    } catch (erro) {
      mostrarToast(mensagemDeErro(erro, 'Não foi possível salvar a unidade.'), 'erro');
    } finally {
      setSalvando(false);
    }
  }

  async function removerUnidade(u: UnidadeResponse): Promise<void> {
    try {
      await deletarUnidade(u.id);
      setUnidades(prev => prev.filter(item => item.id !== u.id));
      mostrarToast(`Unidade "${u.nome}" removida.`, 'removido');
    } catch (erro) {
      mostrarToast(mensagemDeErro(erro, 'Não foi possível remover a unidade.'), 'erro');
    }
  }

  if (carregando) {
    return (
      <main className="principal__planos">
        <div className="pagina-carregando">
          <i className="fa-solid fa-scissors fa-spin"></i>
          <p>Carregando unidades...</p>
        </div>
      </main>
    );
  }

  return (
    <>
      <main className="principal__planos">
        <TituloTextoPadrao
          titulo="Nossas Unidades"
          texto="Encontre a unidade mais próxima de você"
        />
        <Search />

        {isAdmin && (
          <div className="admin__adicionar">
            <button className="admin__botao-adicionar" onClick={() => { setEditandoId(null); setModalAberto(true); }}>
              <i className="fa-solid fa-plus"></i> Adicionar Unidade
            </button>
          </div>
        )}

        {erroCarregamento && (
          <div className="pagina-vazia">
            <i className="fa-solid fa-plug-circle-xmark"></i>
            <p>Não foi possível carregar as unidades. Tente novamente em instantes.</p>
          </div>
        )}

        <section className="unidades__cartoes-container">
          {unidades.map(u => (
            <Local
              key={u.id}
              nomeUnidade={u.nome}
              endereco={u.endereco}
              telefone={u.telefone ?? ''}
              horario={u.horarioFuncionamento ?? ''}
              mapaUrl={gerarUrlMapa(u.endereco)}
              isAdmin={isAdmin}
              aoAgendar={() => navigate('/agendar', { state: { unidadeId: u.id } })}
              aoEditar={() => abrirEdicao(u)}
              aoDeletar={() => removerUnidade(u)}
            />
          ))}
        </section>
      </main>

      {modalAberto && (
        <Modal
          titulo={editandoId !== null ? 'Editar Unidade' : 'Adicionar Unidade'}
          onFechar={fecharModal}
        >
          <form className="modal__form" onSubmit={handleSalvar}>
            <div className="modal__campo">
              <label htmlFor="nome">Nome da unidade</label>
              <input id="nome" type="text" name="nome" value={form.nome} onChange={handleChange} placeholder="Ex: Unidade Vila Madalena" maxLength={100} required />
            </div>
            <div className="modal__campo">
              <label htmlFor="endereco">Endereço completo</label>
              <input id="endereco" type="text" name="endereco" value={form.endereco} onChange={handleChange} placeholder="Ex: Rua das Flores, 123 - Bairro, SP" maxLength={255} required />
            </div>
            <div className="modal__campo">
              <label htmlFor="telefone">Telefone</label>
              <input
                id="telefone"
                type="tel"
                name="telefone"
                value={form.telefone}
                onChange={handleChange}
                placeholder="(11) 3333-4444"
                required
                className={errosCampos.telefone ? 'input--invalido' : ''}
              />
              {errosCampos.telefone && <span className="erro-campo">{errosCampos.telefone}</span>}
            </div>
            <div className="modal__campo">
              <label htmlFor="horarioFuncionamento">Horário de funcionamento</label>
              <input id="horarioFuncionamento" type="text" name="horarioFuncionamento" value={form.horarioFuncionamento} onChange={handleChange} placeholder="Ex: Seg-Sáb: 9h-20h" maxLength={100} required />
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

export default UnidadesPage;
