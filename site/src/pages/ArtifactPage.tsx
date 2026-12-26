import { sourceUrl, type Artifact, type Catalog } from '../data';
import { to } from '../router';
import { Body, Command, Kind } from '../ui';

export function ArtifactPage({ catalog, artifact }: { catalog: Catalog; artifact: Artifact }) {
  const plugin = catalog.plugins.find((p) => p.name === artifact.plugin);
  return (
    <>
      <p className="crumb"><a href={to.plugin(artifact.plugin)}>{artifact.plugin}</a></p>
      <h1 tabIndex={-1} className="mono">{artifact.name}</h1>
      <p><Kind kind={artifact.kind} /></p>
      <p className="lead">{artifact.description}</p>
      <dl className="facts">
        <div><dt>Full name</dt><dd className="mono">{artifact.fullName}</dd></div>
        {artifact.kind === 'skill' && (
          <div><dt>Starts</dt><dd>{artifact.manualOnly ? 'only when you call it' : 'when the task matches, or when you call it'}</dd></div>
        )}
        {artifact.model && <div><dt>Model</dt><dd>{artifact.model}</dd></div>}
        {artifact.tools && <div><dt>Tools</dt><dd>{artifact.tools.join(', ')}</dd></div>}
        <div><dt>Source</dt><dd><a href={sourceUrl(catalog, artifact.path)} rel="noopener noreferrer">{artifact.path}</a></dd></div>
      </dl>
      {plugin && <><p className="hint">It comes with its plugin:</p><Command text={plugin.install} label="Copy install" /></>}
      <section>
        <h2>What Claude reads</h2>
        <Body path={artifact.body} what="the text" />
      </section>
    </>
  );
}
