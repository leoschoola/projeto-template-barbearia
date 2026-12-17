import { useState, useEffect } from 'react';
import Products from '../components/Products';
import TituloTextoPadrao from '../components/TituloTextoPadrao';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { mascaraPreco } from '../utils/validacoes';
import { mensagemDeErro } from '../api/config';
import { ACCEPT_IMAGEM, lerImagem } from '../utils/imagem';
import {
  ProdutoResponse,
  listarProdutos,
  criarProduto,
  atualizarProduto,
  deletarProduto,
} from '../api/produto';
import './BarberPage.css';

interface NovoProdutoForm {
  nomeProduto: string;
  valor: string;
  imagemUrl: string;
}

const formVazio: NovoProdutoForm = {
  nomeProduto: '',
  valor: '',
  imagemUrl: '',
};

function parsearPreco(valor: string): number {
  const clean = valor.replace(/[^0-9,.]/g, '').replace(',', '.');
  return parseFloat(clean) || 0;
}

function formatarPreco(preco: number): string {
  return preco.toFixed(2).replace('.', ',');
}

function ProductsPage() {
  const [produtos, setProdutos] = useState<ProdutoResponse[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [modalAberto, setModalAberto] = useState<boolean>(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<NovoProdutoForm>(formVazio);
  const [errosCampos, setErrosCampos] = useState<{ valor?: string }>({});
  const { perfil } = useAuth();
  const { mostrarToast } = useToast();
  const isAdmin = perfil === 'ADMIN';

  useEffect(() => {
    listarProdutos()
      .then(setProdutos)
      .catch(() => setErroCarregamento(true))
      .finally(() => setCarregando(false));
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>): void {
    const { name, value } = e.target;
    if (name === 'valor') {
      setForm(prev => ({ ...prev, valor: mascaraPreco(value) }));
      if (errosCampos.valor) setErrosCampos(prev => ({ ...prev, valor: '' }));
    } else {
      setForm(prev => ({ ...prev, [name]: value }));
    }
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

  function abrirEdicao(p: ProdutoResponse): void {
    setForm({
      nomeProduto: p.nome,
      valor: formatarPreco(p.preco),
      imagemUrl: p.imagemUrl ?? '',
    });
    setEditandoId(p.id);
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

    if (!form.valor || !/^\d+(?:,\d{1,2})?$/.test(form.valor)) {
      setErrosCampos({ valor: 'Informe um preço válido. Ex: 52,90' });
      return;
    }

    const produtoAtual = produtos.find(p => p.id === editandoId);
    const dados = {
      nome: form.nomeProduto,
      preco: parsearPreco(form.valor),
      imagemUrl: form.imagemUrl || undefined,
      // Campos que o formulário não edita são preservados.
      descricao: produtoAtual?.descricao,
      estoque: produtoAtual?.estoque,
    };

    setSalvando(true);
    try {
      if (editandoId !== null) {
        const atualizado = await atualizarProduto(editandoId, dados);
        setProdutos(prev => prev.map(p => p.id === editandoId ? atualizado : p));
        mostrarToast(`Produto "${atualizado.nome}" atualizado com sucesso!`);
      } else {
        const novo = await criarProduto(dados);
        setProdutos(prev => [...prev, novo]);
        mostrarToast(`Produto "${novo.nome}" adicionado com sucesso!`);
      }
      fecharModal();
    } catch (erro) {
      mostrarToast(mensagemDeErro(erro, 'Não foi possível salvar o produto.'), 'erro');
    } finally {
      setSalvando(false);
    }
  }

  async function removerProduto(p: ProdutoResponse): Promise<void> {
    try {
      await deletarProduto(p.id);
      setProdutos(prev => prev.filter(item => item.id !== p.id));
      mostrarToast(`Produto "${p.nome}" removido.`, 'removido');
    } catch (erro) {
      mostrarToast(mensagemDeErro(erro, 'Não foi possível remover o produto.'), 'erro');
    }
  }

  if (carregando) {
    return (
      <main className="principal__planos">
        <div className="pagina-carregando">
          <i className="fa-solid fa-scissors fa-spin"></i>
          <p>Carregando produtos...</p>
        </div>
      </main>
    );
  }

  return (
    <>
      <main className="principal__planos">
        <TituloTextoPadrao
          titulo="Nossos Produtos"
          texto="Produtos premium selecionados para você cuidar do seu visual em casa"
        />

        {isAdmin && (
          <div className="admin__adicionar">
            <button className="admin__botao-adicionar" onClick={() => { setEditandoId(null); setModalAberto(true); }}>
              <i className="fa-solid fa-plus"></i> Adicionar Produto
            </button>
          </div>
        )}

        {erroCarregamento && (
          <div className="pagina-vazia">
            <i className="fa-solid fa-plug-circle-xmark"></i>
            <p>Não foi possível carregar os produtos. Tente novamente em instantes.</p>
          </div>
        )}

        <section className="produtos__cartoes-container">
          {produtos.map(p => (
            <Products
              key={p.id}
              img={p.imagemUrl || 'produtos'}
              nomeProduto={p.nome}
              valor={formatarPreco(p.preco)}
              isAdmin={isAdmin}
              aoAdicionarCarrinho={() => mostrarToast(`"${p.nome}" adicionado ao carrinho!`)}
              aoEditar={() => abrirEdicao(p)}
              aoDeletar={() => removerProduto(p)}
            />
          ))}
        </section>

        <section className="produtos__final">
          <button className="produtos__ver-todos" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            Ver Todos os Produtos
          </button>
        </section>
      </main>

      {modalAberto && (
        <Modal
          titulo={editandoId !== null ? 'Editar Produto' : 'Adicionar Produto'}
          onFechar={fecharModal}
        >
          <form className="modal__form" onSubmit={handleSalvar}>
            <div className="modal__campo">
              <label htmlFor="nomeProduto">Nome do produto</label>
              <input id="nomeProduto" type="text" name="nomeProduto" value={form.nomeProduto} onChange={handleChange} placeholder="Ex: Cera Matte Extreme" maxLength={100} required />
            </div>
            <div className="modal__campo">
              <label htmlFor="valor">Preço (R$)</label>
              <input
                id="valor"
                type="text"
                inputMode="decimal"
                name="valor"
                value={form.valor}
                onChange={handleChange}
                placeholder="Ex: 52,90"
                required
                className={errosCampos.valor ? 'input--invalido' : ''}
              />
              {errosCampos.valor && <span className="erro-campo">{errosCampos.valor}</span>}
            </div>
            <div className="modal__campo">
              <label htmlFor="imagem-produto">Foto do produto</label>
              <input id="imagem-produto" type="file" accept={ACCEPT_IMAGEM} onChange={handleImagemChange} />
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

export default ProductsPage;
