import { Link, NavLink } from 'react-router-dom';

function Header() {
  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <Link to="/" className="text-2xl font-bold tracking-tight text-primary">
          LavandariaPro
        </Link>

        <nav className="flex items-center gap-8">
          <NavLink to="/" className="text-sm font-medium text-text-muted hover:text-primary">
            Início
          </NavLink>

          <NavLink to="/servicos" className="text-sm font-medium text-text-muted hover:text-primary">
            Serviços
          </NavLink>

          <NavLink to="/sobre" className="text-sm font-medium text-text-muted hover:text-primary">
            Sobre nós
          </NavLink>

          <NavLink to="/contactos" className="text-sm font-medium text-text-muted hover:text-primary">
            Contactos
          </NavLink>

          <Link
            to="/solicitar-recolha"
            className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover"
          >
            Solicitar Recolha
          </Link>

          <Link
            to="/login"
            className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-white transition hover:bg-primary-hover"
          >
            Área reservada
          </Link>
        </nav>
      </div>
    </header>
  );
}

export default Header;