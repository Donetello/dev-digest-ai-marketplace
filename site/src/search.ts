import MiniSearch from 'minisearch';
import type { Catalog } from './data';

export interface Entry {
  id: string;
  kind: 'plugin' | 'skill' | 'agent';
  name: string;
  fullName: string;
  plugin: string;
  description: string;
  keywords: string;
  body: string;
}

/** One entry per plugin and artifact. `bodies` maps the path of a body to its text; missing ones are left empty. */
export function toEntries(catalog: Catalog, bodies: ReadonlyMap<string, string>): Entry[] {
  return [
    ...catalog.plugins.map((p): Entry => ({
      id: p.name, kind: 'plugin', name: p.name, fullName: p.name, plugin: p.name, description: p.description,
      keywords: p.keywords.join(' '), body: bodies.get(p.bodies.readme) ?? '',
    })),
    ...catalog.artifacts.map((a): Entry => ({
      id: a.id, kind: a.kind, name: a.name, fullName: a.fullName, plugin: a.plugin, description: a.description,
      keywords: '', body: bodies.get(a.body) ?? '',
    })),
  ];
}

export const bodyPaths = (catalog: Catalog) => [...catalog.plugins.map((p) => p.bodies.readme), ...catalog.artifacts.map((a) => a.body)];

/** Entries that contain every word; if there are none, entries that contain some. An empty query gives everything. */
export function createSearch(entries: Entry[]): (query: string) => Entry[] {
  const byId = new Map(entries.map((e) => [e.id, e]));
  const index = new MiniSearch<Entry>({
    fields: ['name', 'fullName', 'keywords', 'description', 'body'],
    searchOptions: { boost: { name: 5, fullName: 5, keywords: 3, description: 2, body: 1 }, prefix: true, fuzzy: 0.2 },
  });
  index.addAll(entries);
  return (query) => {
    if (!query.trim()) return entries;
    const all = index.search(query, { combineWith: 'AND' });
    return (all.length ? all : index.search(query)).flatMap((hit) => byId.get(hit.id as string) ?? []);
  };
}
