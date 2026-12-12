import { useEffect, useState } from 'react';
import type { AppInfo } from '../electron';
import { getAppInfo } from '../utils/desktop';

const PLATFORM_NAMES: Record<string, string> = {
  darwin: 'macOS',
  win32: 'Windows',
  linux: 'Linux',
};

export const Footer = () => {
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);

  useEffect(() => {
    let isCancelled = false;
    void getAppInfo().then((info) => {
      if (!isCancelled) {
        setAppInfo(info);
      }
    });
    return () => {
      isCancelled = true;
    };
  }, []);

  return (
    <footer className="footer">
      <span>
        {appInfo
          ? `${appInfo.name} ${appInfo.version} · ${PLATFORM_NAMES[appInfo.platform] ?? appInfo.platform}`
          : 'FilmShelf · web version'}
      </span>
      <span>
        Posters courtesy of{' '}
        <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">
          TMDB
        </a>
      </span>
    </footer>
  );
};
