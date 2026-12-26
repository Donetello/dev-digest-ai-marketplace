import { useState } from 'react';
import { loadJson, useLoad, type Catalog, type Stats } from '../data';
import { to } from '../router';
import { count } from '../ui';

const loadStats = (path: string) => loadJson<Stats>(path);

export function Home({ catalog }: { catalog: Catalog }) {
  const [query, setQuery] = useState('');
  const stats = useLoad('stats.json', loadStats);
  const kinds = new Map(catalog.artifacts.map((a) => [a.id, a.kind]));
  return (
    <>
      <h1 tabIndex={-1}>Plugins that take a feature from request to verified code</h1>
      <p className="lead">
        A Spec-Driven Development workflow for Claude Code, and the engineering skills, research and review agents it stands on.
        Install the workflow and the rest comes with it.
      </p>
      <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); window.location.hash = to.search(query.trim()); }}>
        <label className="visually-hidden" htmlFor="home-search">Search plugins, skills and agents</label>
        <input id="home-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try drizzle, acceptance criteria, review" />
        <button type="submit">Search</button>
      </form>
      {stats.state === 'ready' && (
        <p className="counts">{count(stats.value.plugins, 'plugin')}, {count(stats.value.skills, 'skill')}, {count(stats.value.agents, 'agent')}</p>
      )}
      <ul className="cards">
        {catalog.plugins.map((p) => {
          const skills = p.artifacts.filter((id) => kinds.get(id) === 'skill').length;
          const agents = p.artifacts.length - skills;
          return (
            <li key={p.name} className="card">
              <h2><a href={to.plugin(p.name)}>{p.name}</a></h2>
              <p className="meta">{p.version}{!p.released && ', not released'}</p>
              <p>{p.description}</p>
              <p className="meta">{[skills && count(skills, 'skill'), agents && count(agents, 'agent')].filter(Boolean).join(', ')}</p>
              {p.dependencies.length > 0 && (
                <p className="needs">Brings {p.dependencies.map((d) => <a key={d.name} href={to.plugin(d.name)}>{d.name}</a>)}</p>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
