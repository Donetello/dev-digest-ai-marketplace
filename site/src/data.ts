import { useCallback, useEffect, useState } from 'react';

export interface Plugin {
  name: string;
  version: string;
  released: boolean;
  description: string;
  owner: string | null;
  license: string | null;
  keywords: string[];
  path: string;
  install: string;
  minClaudeCode: string | null;
  dependencies: { name: string; range: string | null }[];
  dependents: string[];
  artifacts: string[];
  bodies: { readme: string; changelog: string; compatibility: string };
}

export interface Artifact {
  id: string;
  kind: 'skill' | 'agent';
  name: string;
  fullName: string;
  plugin: string;
  description: string;
  manualOnly: boolean;
  model: string | null;
  tools: string[] | null;
  path: string;
  body: string;
}

export interface Catalog {
  schemaVersion: number;
  generatedAt: string;
  commit: string;
  marketplace: { name: string; repo: string; owner: string | null };
  plugins: Plugin[];
  artifacts: Artifact[];
}

export interface Release {
  plugin: string;
  version: string;
  date: string | null;
  tag: string | null;
  notes: string;
}

export interface Stats {
  plugins: number;
  skills: number;
  agents: number;
  releases: number;
}

const cache = new Map<string, Promise<string>>();

/** Text of a generated file. Kept for the visit; a failure is forgotten, so that Retry asks again. */
export function loadText(path: string): Promise<string> {
  const known = cache.get(path);
  if (known) return known;
  const request = fetch(import.meta.env.BASE_URL + path).then((response) => {
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return response.text();
  });
  request.catch(() => cache.delete(path));
  cache.set(path, request);
  return request;
}

export const loadJson = async <T>(path: string): Promise<T> => JSON.parse(await loadText(path)) as T;

export type Load<T> = { state: 'loading' } | { state: 'failed'; retry: () => void } | { state: 'ready'; value: T };

/** Runs `load` for `key`. A result that arrives after the key changed is dropped. */
export function useLoad<T>(key: string, load: (key: string) => Promise<T>): Load<T> {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; attempt: number; value?: T; failed?: boolean }>();
  useEffect(() => {
    let current = true;
    load(key).then(
      (value) => { if (current) setResult({ key, attempt, value }); },
      () => { if (current) setResult({ key, attempt, failed: true }); },
    );
    return () => { current = false; };
  }, [key, load, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  if (!result || result.key !== key || result.attempt !== attempt) return { state: 'loading' };
  return result.failed ? { state: 'failed', retry } : { state: 'ready', value: result.value as T };
}

export const sourceUrl = (catalog: Catalog, path: string) => `https://github.com/${catalog.marketplace.repo}/tree/${catalog.commit}/${path}`;
