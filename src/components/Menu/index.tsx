import './Menu.css';

interface MenuProps {
  aberto: boolean;
  toggle: () => void;
}

const Menu = ({ aberto, toggle }: MenuProps) => {
  return (
    <button
      className={`menu-hamburguer ${aberto ? 'ativo' : ''}`}
      onClick={toggle}
      aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
      aria-expanded={aberto}
      aria-controls="menu-principal"
    >
      <span />
      <span />
      <span />
    </button>
  );
};

export default Menu;
