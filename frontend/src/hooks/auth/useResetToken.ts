import { useEffect, useState } from 'react';

const TOKEN_FRAGMENT = /^#token=([\w-]+\.[\w-]+\.[\w-]+)$/;

export const useResetToken = () => {
  const [token, setToken] = useState<string | null>();

  useEffect(() => {
    const readToken = () => {
      const { hash, pathname, search } = window.location;
      const tokenFromUrl = TOKEN_FRAGMENT.exec(hash)?.[1];

      // Strict Mode runs this effect twice and the second run sees a clean URL.
      setToken((current) => tokenFromUrl ?? current ?? null);

      if (!hash) return;

      // Next.js restores the address from "as" on back and forward navigation.
      const cleanPath = `${pathname}${search}`;
      window.history.replaceState(
        { ...window.history.state, as: cleanPath },
        '',
        cleanPath
      );
    };

    readToken();
    window.addEventListener('hashchange', readToken);

    return () => window.removeEventListener('hashchange', readToken);
  }, []);

  return { token, isReading: token === undefined };
};
