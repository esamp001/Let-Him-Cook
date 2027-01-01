import { useCallback, useState } from 'react';

// Returns a ref for an element and the height that it has now.
export const useElementHeight = () => {
  const [height, setHeight] = useState(0);

  const elementRef = useCallback((element: HTMLElement | null) => {
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => setHeight(entry.contentRect.height));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { elementRef, height };
};
