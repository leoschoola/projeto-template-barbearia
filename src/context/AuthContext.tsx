import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { apiCall, LoginResponse, registrarLogout } from '../api/config';

export type Perfil = 'ADMIN' | 'USER' | 'BARBEIRO';

interface AuthContextData {
  token: string | null;
  perfil: Perfil | null;
  email: string | null;
  nome: string | null;
  userId: number | null;
  isLogado: boolean;
  login: (email: string, senha: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

/** Decodifica o payload do JWT e verifica se está expirado. */
function tokenExpirado(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return typeof payload.exp === 'number' && payload.exp * 1000 < Date.now();
  } catch {
    return true; // token malformado = inválido
  }
}

function limparStorage(): void {
  localStorage.removeItem('fahcortes_token');
  localStorage.removeItem('fahcortes_perfil');
  localStorage.removeItem('fahcortes_email');
  localStorage.removeItem('fahcortes_nome');
  localStorage.removeItem('fahcortes_userId');
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    const salvo = localStorage.getItem('fahcortes_token');
    if (salvo && tokenExpirado(salvo)) {
      limparStorage();
      return null;
    }
    return salvo;
  });

  const [perfil, setPerfil] = useState<Perfil | null>(() =>
    token ? (localStorage.getItem('fahcortes_perfil') as Perfil | null) : null
  );
  const [email, setEmail] = useState<string | null>(() =>
    token ? localStorage.getItem('fahcortes_email') : null
  );
  const [nome, setNome] = useState<string | null>(() =>
    token ? localStorage.getItem('fahcortes_nome') : null
  );
  const [userId, setUserId] = useState<number | null>(() => {
    if (!token) return null;
    const saved = localStorage.getItem('fahcortes_userId');
    const id = saved ? Number(saved) : null;
    return id && !isNaN(id) ? id : null;
  });

  async function login(emailParam: string, senha: string): Promise<void> {
    const resposta = await apiCall('/login', {
      method: 'POST',
      body: JSON.stringify({ email: emailParam, senha }),
    });

    if (!resposta.ok) {
      throw new Error('Email ou senha inválidos');
    }

    const dados: LoginResponse = await resposta.json();
    const perfilRecebido: Perfil = dados.role ?? 'USER';

    localStorage.setItem('fahcortes_token', dados.token);
    localStorage.setItem('fahcortes_perfil', perfilRecebido);
    localStorage.setItem('fahcortes_email', emailParam);
    setToken(dados.token);
    setPerfil(perfilRecebido);
    setEmail(emailParam);

    // Busca nome e id do usuário pelo email
    try {
      const userResp = await apiCall(
        `/usuarios/email?email=${encodeURIComponent(emailParam)}`,
        { token: dados.token }
      );
      if (userResp.ok) {
        const usuario = await userResp.json();
        const nomeUsuario: string = usuario.nome ?? '';
        const idUsuario: number = Number(usuario.id);
        if (!isNaN(idUsuario)) {
          localStorage.setItem('fahcortes_nome', nomeUsuario);
          localStorage.setItem('fahcortes_userId', String(idUsuario));
          setNome(nomeUsuario);
          setUserId(idUsuario);
        }
      }
    } catch {
      // Backend pode estar indisponível
    }
  }

  const logout = useCallback((): void => {
    limparStorage();
    setToken(null);
    setPerfil(null);
    setEmail(null);
    setNome(null);
    setUserId(null);
  }, []);

  useEffect(() => {
    registrarLogout(logout);
  }, [logout]);

  return (
    <AuthContext.Provider value={{ token, perfil, email, nome, userId, isLogado: !!token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextData {
  return useContext(AuthContext);
}
