import type { Catalog } from '../data';
import { to } from '../router';
import { Command } from '../ui';

export function GettingStarted({ catalog }: { catalog: Catalog }) {
  const { name, repo } = catalog.marketplace;
  // Not the short owner/repo: with it, the versions of dependencies are looked up over SSH, which fails without a key.
  const address = `https://github.com/${repo}.git`;
  // The plugin that brings the most others with it is the one to start with.
  const main = [...catalog.plugins].sort((a, b) => b.dependencies.length - a.dependencies.length)[0];
  if (!main) return <><h1 tabIndex={-1}>Getting started</h1><p>The catalog has no plugins yet.</p></>;
  const id = `${main.name}@${name}`;
  return (
    <>
      <h1 tabIndex={-1}>Getting started</h1>
      <p className="lead">Run these in a terminal, in the project that should use the workflow.</p>
      {!main.released && <p className="note">Version {main.version} is not released yet: until it is, you install the current state of the main branch.</p>}

      <h2>Add the marketplace</h2>
      <Command text={`claude plugin marketplace add ${address} --scope project`} />
      <p>Project scope writes to <code>.claude/settings.json</code>, so your team gets the same setup. Leave it out to install for yourself only.</p>

      <h2>Install</h2>
      <Command text={`claude plugin install ${id} --scope project`} />
      {main.dependencies.length > 0 && (
        <p>This also installs {main.dependencies.map((d, i) => <span key={d.name}>{i > 0 && (i === main.dependencies.length - 1 ? ' and ' : ', ')}<a href={to.plugin(d.name)}>{d.name}</a></span>)}.</p>
      )}
      <p>Remove local copies of the same agents and skills from <code>.claude/</code> first. Otherwise you cannot tell which copy answered.</p>

      <h2>Check</h2>
      <Command text="claude plugin list --json" />
      <p>No plugin should have an <code>errors</code> field. Then start a new session or run <code>/reload-plugins</code>.</p>

      <h2>Update</h2>
      <p>The catalog and the plugin are updated separately.</p>
      <Command text={`claude plugin marketplace update ${name}`} />
      <Command text={`claude plugin update ${id} --scope project`} />

      <h2>Go back to the stable version</h2>
      <p>There is no rollback command. Going back means installing from the stable channel, a marketplace of its own.</p>
      <Command text={`claude plugin uninstall ${id} --scope project --prune -y`} />
      <Command text={`claude plugin marketplace add ${address}#stable --scope project`} />
      <Command text={`claude plugin install ${main.name}@${name}-stable --scope project`} />
      <p>
        What happens to your files, and how to return: <a href={`https://github.com/${repo}/blob/${catalog.commit}/docs/RELEASES.md#channels`} rel="noopener noreferrer">Releases</a>.
      </p>
    </>
  );
}
