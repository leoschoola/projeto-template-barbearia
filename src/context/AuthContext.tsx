import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { registrarLogout, Perfil } from '../api/config';
import { autenticar } from '../api/auth';

export type { Perfil };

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
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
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
    const id = Number(localStorage.getItem('fahcortes_userId'));
    return id && !isNaN(id) ? id : null;
  });

  async function login(emailParam: string, senha: string): Promise<void> {
    // POST /auth/login já devolve token + dados do usuário + perfil (um único request).
    const dados = await autenticar(emailParam, senha);

    localStorage.setItem('fahcortes_token', dados.token);
    localStorage.setItem('fahcortes_perfil', dados.role);
    localStorage.setItem('fahcortes_email', dados.usuario.email);
    localStorage.setItem('fahcortes_nome', dados.usuario.nome);
    localStorage.setItem('fahcortes_userId', String(dados.usuario.id));
    setToken(dados.token);
    setPerfil(dados.role);
    setEmail(dados.usuario.email);
    setNome(dados.usuario.nome);
    setUserId(dados.usuario.id);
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
