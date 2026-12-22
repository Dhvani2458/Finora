import { useEffect } from 'react';

export const useDocumentTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} · Finora` : 'Finora — Smart Personal Finance Manager';
  }, [title]);
};
