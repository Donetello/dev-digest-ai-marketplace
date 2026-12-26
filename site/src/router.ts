import { useSyncExternalStore } from 'react';

export interface Route {
  /** Parts of the path: `#/plugin/zod` is ['plugin', 'zod']. */
  parts: string[];
  path: string;
  query: URLSearchParams;
}

export function parseRoute(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#/, '').split(/\?(.*)/s);
  let parts: string[];
  try {
    parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  } catch {
    parts = ['malformed address'];
  }
  return { parts, path, query: new URLSearchParams(query) };
}

const subscribe = (changed: () => void) => {
  window.addEventListener('hashchange', changed);
  return () => window.removeEventListener('hashchange', changed);
};

export const useRoute = (): Route => parseRoute(useSyncExternalStore(subscribe, () => window.location.hash));

export const to = {
  home: '#/',
  search: (q = '') => (q ? `#/search?q=${encodeURIComponent(q)}` : '#/search'),
  plugin: (name: string, doc?: string) => `#/plugin/${encodeURIComponent(name)}${doc ? `?doc=${doc}` : ''}`,
  artifact: (id: string) => `#/artifact/${encodeURIComponent(id)}`,
  whatsNew: '#/whats-new',
  gettingStarted: '#/getting-started',
};

/** Changes the address without a new step in the browser history. */
export const replaceRoute = (hash: string) => window.location.replace(hash);
