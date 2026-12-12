import { Link, useLocation } from 'react-router-dom';
import { useDocumentTitle } from '../utils/useDocumentTitle';

export const NotFoundPage = () => {
  useDocumentTitle('Page not found');
  const location = useLocation();

  return (
    <section className="empty-state">
      <span className="not-found__icon" aria-hidden="true">🎬</span>
      <h1 className="page-title">404 · Page not found</h1>
      <p className="empty-message">
        The path <code>{location.pathname}</code> does not exist. This page is off the reel.
      </p>
      <Link to="/" className="button">
        Back to home
      </Link>
    </section>
  );
};
