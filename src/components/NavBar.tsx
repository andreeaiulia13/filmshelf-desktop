import { NavLink } from 'react-router-dom';

const getLinkClass = ({ isActive }: { isActive: boolean }): string =>
  isActive ? 'nav__link nav__link--active' : 'nav__link';

export const NavBar = () => (
  <nav className="nav" aria-label="Main navigation">
    <NavLink to="/" end className={getLinkClass}>
      Catalog
    </NavLink>
    <NavLink to="/basket" className={getLinkClass}>
      My basket
    </NavLink>
  </nav>
);
