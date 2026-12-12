import { useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';

export const APP_TITLE = 'FilmShelf';

export interface LayoutOutletContext {
  setPageTitle: (pageTitle: string) => void;
}

export const useDocumentTitle = (pageTitle: string): void => {
  const { setPageTitle } = useOutletContext<LayoutOutletContext>();

  useEffect(() => {
    setPageTitle(pageTitle);
  }, [pageTitle, setPageTitle]);
};
