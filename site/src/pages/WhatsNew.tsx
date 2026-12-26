import { loadJson, useLoad, type Release } from '../data';
import { Markdown } from '../markdown';
import { to } from '../router';
import { Loaded } from '../ui';

const loadReleases = (path: string) => loadJson<Release[]>(path);
const day = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export function WhatsNew() {
  return (
    <>
      <h1 tabIndex={-1}>What’s new</h1>
      <Loaded load={useLoad('releases.json', loadReleases)} what="the releases">
        {(releases) => (releases.length === 0 ? <p>No versions yet.</p> : (
          <ol className="releases">
            {releases.map((r) => (
              <li key={`${r.plugin} ${r.version}`}>
                <h2><a href={to.plugin(r.plugin, 'changelog')}>{r.plugin}</a> {r.version}</h2>
                <p className="meta">{r.date ? <time dateTime={r.date}>{day.format(new Date(r.date))}</time> : 'Not released yet'}</p>
                <Markdown source={r.notes} />
              </li>
            ))}
          </ol>
        ))}
      </Loaded>
    </>
  );
}
