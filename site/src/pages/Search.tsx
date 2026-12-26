import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadText, useLoad, type Catalog } from '../data';
import { replaceRoute, to } from '../router';
import { bodyPaths, createSearch, toEntries } from '../search';
import { count, Kind } from '../ui';

const NO_BODIES: ReadonlyMap<string, string> = new Map();

export function Search({ catalog, query }: { catalog: Catalog; query: string }) {
  const [text, setText] = useState(query);
  const typed = useRef(query);
  // Back, forward or a link changed the address: follow it.
  useEffect(() => {
    if (query !== typed.current) { typed.current = query; setText(query); }
  }, [query]);
  const change = (value: string) => {
    typed.current = value;
    setText(value);
    replaceRoute(to.search(value));
  };

  const loadBodies = useCallback(async () => {
    const paths = bodyPaths(catalog);
    const results = await Promise.allSettled(paths.map(loadText));
    return { texts: new Map(results.flatMap((r, i) => (r.status === 'fulfilled' ? [[paths[i]!, r.value] as const] : []))), missing: results.filter((r) => r.status === 'rejected').length };
  }, [catalog]);
  const bodies = useLoad('bodies', loadBodies);
  const texts = bodies.state === 'ready' ? bodies.value.texts : NO_BODIES;
  const search = useMemo(() => createSearch(toEntries(catalog, texts)), [catalog, texts]);
  const results = useMemo(() => search(text), [search, text]);

  return (
    <>
      <h1 tabIndex={-1}>Search</h1>
      <div className="search" role="search">
        <label className="visually-hidden" htmlFor="search">Search plugins, skills and agents</label>
        <input id="search" type="search" value={text} onChange={(e) => change(e.target.value)} placeholder="Name, topic or a phrase from the text" autoFocus />
      </div>
      <p className="counts" role="status">
        {results.length ? count(results.length, 'result') : `Nothing matches “${text}”.`}
        {bodies.state === 'loading' && ' Full texts are still loading.'}
        {bodies.state === 'ready' && bodies.value.missing > 0 && ` ${count(bodies.value.missing, 'text')} could not be loaded and ${bodies.value.missing === 1 ? 'is' : 'are'} not searched.`}
      </p>
      {!results.length && <button type="button" onClick={() => { change(''); document.getElementById('search')?.focus(); }}>Clear the search</button>}
      <ul className="rows">
        {results.map((r) => (
          <li key={r.id}>
            <h2><a href={r.kind === 'plugin' ? to.plugin(r.name) : to.artifact(r.id)}>{r.name}</a> <Kind kind={r.kind} /></h2>
            {r.kind !== 'plugin' && <p className="meta">in {r.plugin}</p>}
            <p className="clamp">{r.description}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
