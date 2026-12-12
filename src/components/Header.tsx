import { Link } from 'react-router-dom';

interface HeaderProps {
  title: string;
  totalUnits: number;
}

export const Header = ({ title, totalUnits }: HeaderProps) => (
  <header className="header">
    <Link to="/" className="header__title">
      {title}
    </Link>
    <Link
      to="/basket"
      className="header__basket"
      aria-label={`Basket: ${totalUnits} ${totalUnits === 1 ? 'unit' : 'units'}`}
    >
      <span aria-hidden="true">🧺</span>
      <span className="header__count">{totalUnits}</span>
    </Link>
  </header>
);
