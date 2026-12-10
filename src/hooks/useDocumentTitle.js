import { useEffect } from 'react';

export function useDocumentTitle(title, description) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title ? `${title} | Ruby Mart` : 'Ruby Mart — Your Everyday Shopping Destination';

    if (description) {
      const meta = document.querySelector('meta[name="description"]');
      if (meta) {
        meta.setAttribute('content', description);
      }
    }

    return () => {
      document.title = previousTitle;
    };
  }, [title, description]);
}
