import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { setWindowTitle } from '../utils/desktop';
import { APP_TITLE, type LayoutOutletContext } from '../utils/useDocumentTitle';
import { Footer } from './Footer';
import { Header } from './Header';
import { NavBar } from './NavBar';

interface LayoutProps {
  title: string;
  totalUnits: number;
}

export const Layout = ({ title, totalUnits }: LayoutProps) => {
  const [pageTitle, setPageTitle] = useState<string>(APP_TITLE);

  useEffect(() => {
    document.title = `${pageTitle} | ${APP_TITLE}`;
    void setWindowTitle({ pageTitle, totalUnits });
  }, [pageTitle, totalUnits]);

  const outletContext: LayoutOutletContext = { setPageTitle };

  return (
    <div className="layout">
      <Header title={title} totalUnits={totalUnits} />
      <NavBar />
      <main className="main">
        <Outlet context={outletContext} />
      </main>
      <Footer />
    </div>
  );
};
