import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { validarEmail } from '../utils/validacoes';
import { ErroApi, USAR_MOCK, mensagemDeErro } from '../api/config';
import { CONTA_DEMO } from '../api/mock/dados';
import './LoginPage.css';

const MAX_TENTATIVAS = 5;
const BLOQUEIO_SEGUNDOS = 30;

interface LoginForm {
  email: string;
  senha: string;
}

function LoginPage() {
  const [form, setForm] = useState<LoginForm>({ email: '', senha: '' });
  const [erro, setErro] = useState<string>('');
  const [errosCampos, setErrosCampos] = useState<{ email?: string }>({});
  const [carregando, setCarregando] = useState<boolean>(false);
  const [tentativas, setTentativas] = useState<number>(0);
  const [bloqueadoAte, setBloqueadoAte] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: Location })?.from?.pathname || '/';

  // Countdown de desbloqueio
  useEffect(() => {
    if (!bloqueadoAte) return;

    timerRef.current = setInterval(() => {
      const restante = Math.ceil((bloqueadoAte - Date.now()) / 1000);
      if (restante <= 0) {
        setCountdown(0);
        setBloqueadoAte(null);
        setTentativas(0);
        setErro('');
        if (timerRef.current) clearInterval(timerRef.current);
      } else {
        setCountdown(restante);
      }
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [bloqueadoAte]);

  const estaBloqueado = bloqueadoAte !== null && Date.now() < bloqueadoAte;

  function handleChange(e: React.ChangeEvent<HTMLInputElement>): void {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (name === 'email' && errosCampos.email) {
      setErrosCampos(prev => ({ ...prev, email: '' }));
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (estaBloqueado) return;
    setErro('');

    if (!validarEmail(form.email)) {
      setErrosCampos({ email: 'Informe um e-mail válido.' });
      return;
    }
    setErrosCampos({});
    setCarregando(true);

    try {
      await login(form.email, form.senha);
      navigate(from, { replace: true });
    } catch (e) {
      // Bloqueio do servidor por excesso de tentativas (429): mostra a mensagem com o tempo de espera.
      if (e instanceof ErroApi && e.status === 429) {
        setErro(mensagemDeErro(e));
        return;
      }
      // Servidor fora do ar não conta como tentativa de senha errada.
      if (!(e instanceof ErroApi) || e.status !== 401) {
        setErro('Não foi possível conectar ao servidor. Tente novamente em instantes.');
        return;
      }
      const novasTentativas = tentativas + 1;
      setTentativas(novasTentativas);

      if (novasTentativas >= MAX_TENTATIVAS) {
        const ate = Date.now() + BLOQUEIO_SEGUNDOS * 1000;
        setBloqueadoAte(ate);
        setCountdown(BLOQUEIO_SEGUNDOS);
        setErro(`Muitas tentativas. Aguarde ${BLOQUEIO_SEGUNDOS} segundos.`);
      } else {
        const restam = MAX_TENTATIVAS - novasTentativas;
        setErro(`Email ou senha inválidos. ${restam} tentativa${restam > 1 ? 's' : ''} restante${restam > 1 ? 's' : ''}.`);
      }
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <i className="fa-solid fa-scissors login-logo__icone" />
          <h1 className="login-logo__titulo">Barbearia Fah Cortes</h1>
        </div>

        <p className="login-subtitulo">Entre na sua conta</p>

        {USAR_MOCK && (
          <div className="login-demo">
            <strong>Versão de demonstração</strong><br />
            Conta de cliente: {CONTA_DEMO.email} / {CONTA_DEMO.senha}<br />
            <button
              type="button"
              className="login-demo__botao"
              onClick={() => setForm({ email: CONTA_DEMO.email, senha: CONTA_DEMO.senha })}
            >
              Preencher conta demo
            </button>
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit}>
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
              disabled={estaBloqueado}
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
              placeholder="••••••••"
              maxLength={128}
              required
              disabled={estaBloqueado}
            />
          </div>

          {erro && (
            <p className="login-erro">
              {erro}
              {estaBloqueado && countdown > 0 && (
                <span className="login-countdown"> ({countdown}s)</span>
              )}
            </p>
          )}

          <button
            type="submit"
            className="login-botao"
            disabled={carregando || estaBloqueado}
          >
            {carregando ? 'Entrando...' : estaBloqueado ? `Aguarde ${countdown}s` : 'Entrar'}
          </button>
        </form>

        <p className="login-cadastro">
          Não tem conta?{' '}
          <Link to="/cadastro" className="login-cadastro__link">Cadastre-se</Link>
        </p>
      </div>
    </main>
  );
}

export default LoginPage;
