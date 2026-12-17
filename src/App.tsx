import { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import './App.css';
import './utilities.css';

import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Header from './components/Header';
import CabecalhoNavegacao from './components/Header-navigation';
import Menu from './components/Menu';
import Footer from './components/Footer';

import Home from './pages/Home';
import BarberPage from './pages/BarberPage';
import AgendarPage from './pages/AgendarPage';
import PlanosPage from './pages/PlanosPage';
import UnidadesPage from './pages/UnidadesPage';
import ProductsPage from './pages/ProductsPage';
import LoginPage from './pages/LoginPage';
import CadastroPage from './pages/CadastroPage';
import AgendamentosPage from './pages/AgendamentosPage';
import NotFoundPage from './pages/NotFoundPage';

/** Redireciona para /login se não estiver autenticado. */
function RotaPrivada({ children }: { children: React.ReactNode }) {
  const { isLogado } = useAuth();
  const location = useLocation();
  if (!isLogado) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}

/** Redireciona para / se não for ADMIN ou BARBEIRO. */
function RotaAdminOuBarbeiro({ children }: { children: React.ReactNode }) {
  const { isLogado, perfil } = useAuth();
  if (!isLogado || (perfil !== 'ADMIN' && perfil !== 'BARBEIRO')) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

interface LinkMenuItem {
  texto: string;
  link: string;
  destaque?: boolean;
}

const linksBase: LinkMenuItem[] = [
  { texto: 'Início', link: '/' },
  { texto: 'Barbeiros', link: '/barbeiros' },
  { texto: 'Planos Fidelidade', link: '/planos' },
  { texto: 'Unidades', link: '/unidades' },
  { texto: 'Produtos', link: '/produtos' },
  { texto: 'Agendar horário', link: '/agendar', destaque: true },
];

function AppContent() {
  const [menuAberto, setMenuAberto] = useState<boolean>(false);
  const { isLogado, logout, nome, perfil } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const cabecalhoRef = useRef<HTMLElement>(null);

  // Fecha o menu ao trocar de página (clicar em qualquer link do menu, inclusive o da página atual).
  useEffect(() => {
    setMenuAberto(false);
  }, [location.pathname, location.key]);

  // Fecha o menu com Esc ou com clique/toque fora do cabeçalho.
  useEffect(() => {
    if (!menuAberto) return;
    function aoTeclar(e: KeyboardEvent): void {
      if (e.key === 'Escape') setMenuAberto(false);
    }
    function aoClicarFora(e: PointerEvent): void {
      if (cabecalhoRef.current && !cabecalhoRef.current.contains(e.target as Node)) {
        setMenuAberto(false);
      }
    }
    document.addEventListener('keydown', aoTeclar);
    document.addEventListener('pointerdown', aoClicarFora);
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.removeEventListener('pointerdown', aoClicarFora);
    };
  }, [menuAberto]);

  const linksMenu: LinkMenuItem[] = perfil === 'ADMIN' || perfil === 'BARBEIRO'
    ? [...linksBase.slice(0, 5), { texto: 'Agenda', link: '/agendamentos' }, linksBase[5]]
    : linksBase;

  function toggleMenu(): void {
    setMenuAberto(!menuAberto);
  }

  function handleLogout(): void {
    logout();
    navigate('/');
    setMenuAberto(false);
  }

  return (
    <div className="App">
      <header className="cabecalho" ref={cabecalhoRef}>
        <Header img="icon-tesoura">Barbearia Fah Cortes</Header>

        <Menu aberto={menuAberto} toggle={toggleMenu} />

        <ul id="menu-principal" className={`cabecalho__navegacao ${menuAberto ? 'ativo' : ''}`}>
          {isLogado && (
            <li className="cabecalho__item cabecalho__saudacao">
              Olá, {nome || 'usuário'}
            </li>
          )}
          {linksMenu.map((item, index) => (
            <CabecalhoNavegacao key={index} link={item.link} destaque={item.destaque}>
              {item.texto}
            </CabecalhoNavegacao>
          ))}
          {isLogado ? (
            <li className="cabecalho__item">
              <button
                className="cabecalho__link cabecalho__link--login"
                onClick={handleLogout}
              >
                Sair
              </button>
            </li>
          ) : (
            <CabecalhoNavegacao link="/login" login>
              Fazer Login
            </CabecalhoNavegacao>
          )}
        </ul>
      </header>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/barbeiros" element={<BarberPage />} />
        <Route path="/planos" element={<PlanosPage />} />
        <Route path="/unidades" element={<UnidadesPage />} />
        <Route path="/produtos" element={<ProductsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<CadastroPage />} />
        <Route path="/agendar" element={
          <RotaPrivada><AgendarPage /></RotaPrivada>
        } />
        <Route path="/agendamentos" element={
          <RotaAdminOuBarbeiro><AgendamentosPage /></RotaAdminOuBarbeiro>
        } />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      <Footer />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter basename={process.env.PUBLIC_URL || "/"}>
          <AppContent />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
