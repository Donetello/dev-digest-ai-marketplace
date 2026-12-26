import type { ReactNode } from 'react';
import { sourceUrl, type Catalog, type Plugin } from '../data';
import { to } from '../router';
import { Body, Command } from '../ui';

const DOCS = { readme: 'README', changelog: 'Changelog', compatibility: 'Compatibility' } as const;
type Doc = keyof typeof DOCS;

export function PluginPage({ catalog, plugin, doc }: { catalog: Catalog; plugin: Plugin; doc: string | null }) {
  const shown: Doc = doc && Object.hasOwn(DOCS, doc) ? (doc as Doc) : 'readme';
  const own = catalog.artifacts.filter((a) => a.plugin === plugin.name);
  return (
    <>
      <h1 tabIndex={-1} className="mono">{plugin.name}</h1>
      <p className="lead">{plugin.description}</p>
      <Command text={plugin.install} label="Copy install" />
      <p className="hint">First plugin from here? <a href={to.gettingStarted}>Add the marketplace</a> before you install.</p>

      <dl className="facts">
        <Fact name="Version">{plugin.version}{!plugin.released && ', not released'}</Fact>
        <Fact name="Claude Code">{plugin.minClaudeCode ? `${plugin.minClaudeCode} or later` : 'not stated'}</Fact>
        <Fact name="Owner">{plugin.owner ?? 'not stated'}</Fact>
        <Fact name="Licence">{plugin.license ?? 'not stated'}</Fact>
        <Fact name="Source"><a href={sourceUrl(catalog, plugin.path)} rel="noopener noreferrer">{plugin.path}</a></Fact>
        <Fact name="Depends on">
          {plugin.dependencies.length ? (
            <ul>{plugin.dependencies.map((d) => <li key={d.name}><a href={to.plugin(d.name)}>{d.name}</a> {d.range}</li>)}</ul>
          ) : 'nothing'}
        </Fact>
        <Fact name="Used by">
          {plugin.dependents.length ? (
            <ul>{plugin.dependents.map((d) => <li key={d}><a href={to.plugin(d)}>{d}</a></li>)}</ul>
          ) : 'no other plugin'}
        </Fact>
      </dl>

      {(['skill', 'agent'] as const).map((kind) => {
        const items = own.filter((a) => a.kind === kind);
        return items.length > 0 && (
          <section key={kind}>
            <h2>{kind === 'skill' ? 'Skills' : 'Agents'}</h2>
            <ul className="rows compact">
              {items.map((a) => (
                <li key={a.id}>
                  <h3><a href={to.artifact(a.id)}>{a.name}</a></h3>
                  <p className="clamp">{a.description}</p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <section>
        <h2 className="visually-hidden">Documents</h2>
        <nav className="tabs" aria-label="Documents of this plugin">
          {(Object.keys(DOCS) as Doc[]).map((key) => (
            <a key={key} href={to.plugin(plugin.name, key)} aria-current={key === shown ? 'true' : undefined}>{DOCS[key]}</a>
          ))}
        </nav>
        <Body path={plugin.bodies[shown]} what={`the ${DOCS[shown]}`} />
      </section>
    </>
  );
}

const Fact = ({ name, children }: { name: string; children: ReactNode }) => <div><dt>{name}</dt><dd>{children}</dd></div>;
