import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { mensagemDeErro, USAR_MOCK } from '../api/config';
import { registrar } from '../api/auth';
import { validarEmail, validarSenha } from '../utils/validacoes';
import './LoginPage.css';
import './CadastroPage.css';

// Sem campo de perfil: o cadastro público sempre cria cliente (USER).
// Contas de barbeiro/admin são criadas pela barbearia, não por quem visita o site.
interface CadastroForm {
  nome: string;
  email: string;
  senha: string;
}

function CadastroPage() {
  const [form, setForm] = useState<CadastroForm>({
    nome: '',
    email: '',
    senha: '',
  });
  const [erro, setErro] = useState<string>('');
  const [sucesso, setSucesso] = useState<string>('');
  const [errosCampos, setErrosCampos] = useState<{ email?: string; senha?: string }>({});
  const [carregando, setCarregando] = useState<boolean>(false);
  const navigate = useNavigate();

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>): void {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errosCampos[name as keyof typeof errosCampos]) {
      setErrosCampos(prev => ({ ...prev, [name]: '' }));
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setErro('');
    setSucesso('');

    const novosErros: { email?: string; senha?: string } = {};
    if (!validarEmail(form.email)) {
      novosErros.email = 'Informe um e-mail válido.';
    }
    const erroSenha = validarSenha(form.senha);
    if (erroSenha) {
      novosErros.senha = erroSenha;
    }
    if (Object.keys(novosErros).length > 0) {
      setErrosCampos(novosErros);
      return;
    }
    setErrosCampos({});
    setCarregando(true);

    try {
      await registrar(form);
      setSucesso('Conta criada com sucesso! Redirecionando para o login...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (e) {
      setErro(mensagemDeErro(e, 'Não foi possível criar a conta. Verifique os dados e tente novamente.'));
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-card cadastro-card">
        <div className="login-logo">
          <i className="fa-solid fa-scissors login-logo__icone" />
          <h1 className="login-logo__titulo">Barbearia Fah Cortes</h1>
        </div>

        <p className="login-subtitulo">Crie sua conta</p>

        {USAR_MOCK && (
          <div className="login-demo">
            <strong>Versão de demonstração:</strong> a conta fica salva só neste navegador.
            Não use uma senha que você usa em outros sites.
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-campo">
            <label htmlFor="nome">Nome</label>
            <input
              id="nome"
              type="text"
              name="nome"
              value={form.nome}
              onChange={handleChange}
              placeholder="Seu nome completo"
              maxLength={100}
              required
            />
          </div>

          <div className="login-campo">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="seu@email.com"
              maxLength={150}
              required
              className={errosCampos.email ? 'input--invalido' : ''}
            />
            {errosCampos.email && (
              <span className="login-campo-erro">{errosCampos.email}</span>
            )}
          </div>

          <div className="login-campo">
            <label htmlFor="senha">Senha</label>
            <input
              id="senha"
              type="password"
              name="senha"
              value={form.senha}
              onChange={handleChange}
              placeholder="Mín. 8 caracteres, com letra e número"
              maxLength={128}
              required
              className={errosCampos.senha ? 'input--invalido' : ''}
            />
            {errosCampos.senha && (
              <span className="login-campo-erro">{errosCampos.senha}</span>
            )}
          </div>

          {erro && <p className="login-erro">{erro}</p>}
          {sucesso && <p className="login-sucesso">{sucesso}</p>}

          <button type="submit" className="login-botao" disabled={carregando}>
            {carregando ? 'Criando conta...' : 'Criar Conta'}
          </button>
        </form>

        <p className="login-cadastro">
          Já tem conta?{' '}
          <Link to="/login" className="login-cadastro__link">Fazer login</Link>
        </p>
      </div>
    </main>
  );
}

export default CadastroPage;
