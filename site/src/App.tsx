import { useEffect, useRef } from 'react';
import { loadJson, useLoad, type Catalog } from './data';
import { ArtifactPage } from './pages/ArtifactPage';
import { GettingStarted } from './pages/GettingStarted';
import { Home } from './pages/Home';
import { PluginPage } from './pages/PluginPage';
import { Search } from './pages/Search';
import { WhatsNew } from './pages/WhatsNew';
import { to, useRoute, type Route } from './router';
import { Loaded, NotFound } from './ui';

const loadCatalog = (path: string) => loadJson<Catalog>(path);

export function App() {
  const route = useRoute();
  const catalog = useLoad('index.json', loadCatalog);
  const section = route.parts[0];
  const ready = catalog.state === 'ready';

  // A new page starts at its top, with focus on its title, so that keyboard and screen reader users notice the change.
  const main = useRef<HTMLElement>(null);
  const lastPath = useRef(route.path);
  useEffect(() => {
    const title = main.current?.querySelector('h1');
    document.title = title && section ? `${title.textContent} · dev-digest-ai-marketplace` : 'dev-digest-ai-marketplace';
    if (lastPath.current === route.path) return;
    lastPath.current = route.path;
    window.scrollTo(0, 0);
    if (section !== 'search') title?.focus({ preventScroll: true });
  }, [route.path, section, ready]);

  const link = (href: string, name: string, text: string) => <a href={href} aria-current={section === name ? 'page' : undefined}>{text}</a>;
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>Skip to content</a>
      <header className="top">
        <a className="brand" href={to.home}>dev-digest-ai-marketplace</a>
        <nav aria-label="Main">
          {link(to.search(), 'search', 'Search')}
          {link(to.whatsNew, 'whats-new', 'What’s new')}
          {link(to.gettingStarted, 'getting-started', 'Getting started')}
        </nav>
      </header>
      <main id="main" ref={main} tabIndex={-1}>
        <Loaded load={catalog} what="the catalog">{(value) => <Page route={route} catalog={value} />}</Loaded>
      </main>
      {catalog.state === 'ready' && (
        <footer>
          <a href={`https://github.com/${catalog.value.marketplace.repo}`} rel="noopener noreferrer">Repository</a>
          <span>Built from commit <code>{catalog.value.commit.slice(0, 7)}</code></span>
        </footer>
      )}
    </>
  );
}

function Page({ route, catalog }: { route: Route; catalog: Catalog }) {
  const [section, id, ...rest] = route.parts;
  if (rest.length) return <NotFound />;
  if (section === 'plugin' && id) {
    const plugin = catalog.plugins.find((p) => p.name === id);
    return plugin ? <PluginPage key={id} catalog={catalog} plugin={plugin} doc={route.query.get('doc')} /> : <NotFound what={id} />;
  }
  if (section === 'artifact' && id) {
    const artifact = catalog.artifacts.find((a) => a.id === id);
    return artifact ? <ArtifactPage key={id} catalog={catalog} artifact={artifact} /> : <NotFound what={id} />;
  }
  if (id) return <NotFound />;
  switch (section) {
    case undefined: return <Home catalog={catalog} />;
    case 'search': return <Search catalog={catalog} query={route.query.get('q') ?? ''} />;
    case 'whats-new': return <WhatsNew />;
    case 'getting-started': return <GettingStarted catalog={catalog} />;
    default: return <NotFound />;
  }
}
