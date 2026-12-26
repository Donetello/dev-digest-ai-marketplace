import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Catalog } from '../src/data';
import { parseRoute } from '../src/router';
import { bodyPaths, createSearch, toEntries } from '../src/search';

// The tests read the generated index of this repository: run `npm run build:index` in the root first.
const DATA = resolve(import.meta.dirname, '../public');
if (!existsSync(join(DATA, 'index.json'))) throw new Error('site/public/index.json is missing: run "npm run build:index" in the repository root');
const read = (path: string) => readFileSync(join(DATA, path), 'utf8');
const catalog = JSON.parse(read('index.json')) as Catalog;

let broken: string[];
const writeText = vi.fn<(text: string) => Promise<void>>();

beforeEach(() => {
  broken = [];
  writeText.mockReset().mockResolvedValue(undefined);
  window.scrollTo = vi.fn();
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const path = url.slice(import.meta.env.BASE_URL.length);
    return broken.includes(path) ? new Response('', { status: 503 }) : new Response(read(path));
  }));
});
afterEach(cleanup);

/** Opens the site at an address, with an empty cache. */
async function open(hash: string) {
  window.location.hash = hash;
  vi.resetModules();
  const { App } = await import('../src/App');
  return render(<App />);
}
const title = (name: string | RegExp) => screen.findByRole('heading', { level: 1, name });

test('start page shows every plugin with its version', async () => {
  await open('#/');
  for (const plugin of catalog.plugins) {
    const card = (await screen.findByRole('heading', { level: 2, name: plugin.name })).closest('li')!;
    expect(card.textContent).toContain(plugin.version);
  }
  const kinds = (kind: string) => catalog.artifacts.filter((a) => a.kind === kind).length;
  expect(await screen.findByText(`${catalog.plugins.length} plugins, ${kinds('skill')} skills, ${kinds('agent')} agents`)).toBeTruthy();
});

test.each(catalog.plugins.map((p) => [p.name, p] as const))('page of %s shows what the manifest says', async (name, plugin) => {
  const manifest = JSON.parse(readFileSync(resolve(DATA, '../..', plugin.path, '.claude-plugin/plugin.json'), 'utf8'));
  await open(`#/plugin/${name}`);
  await title(name);
  const fact = (term: string) => screen.getByText(term, { selector: 'dt' }).nextElementSibling as HTMLElement;
  expect(fact('Version').textContent).toMatch(new RegExp(`^${manifest.version}(, not released)?$`));
  for (const d of manifest.dependencies ?? []) expect(fact('Depends on').textContent).toContain(`${d.name} ${d.version}`);
  for (const a of catalog.artifacts.filter((x) => x.plugin === name)) expect(screen.getByRole('link', { name: a.name }).getAttribute('href')).toBe(`#/artifact/${a.id}`);
});

test('Copy install copies the exact command and says so', async () => {
  await open('#/plugin/sdd-engineering');
  fireEvent.click(await screen.findByRole('button', { name: 'Copy install' }));
  expect(await screen.findByText('Copied')).toBeTruthy();
  expect(writeText).toHaveBeenCalledExactlyOnceWith('/plugin install sdd-engineering@dev-digest-ai-marketplace');
});

test('a refused clipboard leaves the command selected', async () => {
  writeText.mockRejectedValue(new Error('denied'));
  await open('#/plugin/sdd-engineering');
  fireEvent.click(await screen.findByRole('button', { name: 'Copy install' }));
  await screen.findByText(/refused/);
  expect(window.getSelection()?.toString()).toBe('/plugin install sdd-engineering@dev-digest-ai-marketplace');
});

test('a document that fails to load does not take the page down, and Retry gets it', async () => {
  broken = ['bodies/research-tools/readme.md'];
  await open('#/plugin/research-tools');
  const alert = await screen.findByRole('alert');
  expect(screen.getByRole('button', { name: 'Copy install' })).toBeTruthy();
  broken = [];
  fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
  expect(await screen.findByRole('heading', { name: 'Limitations' })).toBeTruthy();
});

test('a catalog that fails to load can be retried', async () => {
  broken = ['index.json'];
  await open('#/');
  const retry = await screen.findByRole('button', { name: 'Retry' });
  broken = [];
  fireEvent.click(retry);
  await title(/request to verified code/);
});

test.each(['#/plugin/nope', '#/artifact/nope', '#/nope', '#/plugin', '#/plugin/zod/x', '#/plugin/%E0%A4%A'])('%s is not found', async (hash) => {
  await open(hash);
  await title('Not found');
});

test('getting started adds the marketplace by its HTTPS address, for both channels', async () => {
  await open('#/getting-started');
  await title('Getting started');
  const commands = [...document.querySelectorAll('main code')].map((c) => c.textContent).filter((c) => c?.includes('marketplace add'));
  const address = `https://github.com/${catalog.marketplace.repo}.git`;
  expect(commands).toEqual([`claude plugin marketplace add ${address} --scope project`, `claude plugin marketplace add ${address}#stable --scope project`]);
});

test.each([['#/whats-new', /new/], ['#/getting-started', 'Getting started'], ['#/artifact/sdd-engineering--agent--spec-creator', 'spec-creator']])('%s opens', async (hash, name) => {
  await open(hash);
  await title(name);
});

test('search: the address holds the query, and nothing found can be cleared', async () => {
  await open('#/search?q=xyzzyqwert');
  await screen.findByText(/Nothing matches/);
  fireEvent.click(screen.getByRole('button', { name: 'Clear the search' }));
  await screen.findByText(new RegExp(`^${catalog.plugins.length + catalog.artifacts.length} results`));
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'drizzle' } });
  await waitFor(() => expect(window.location.hash).toBe('#/search?q=drizzle'));
  expect(screen.getAllByRole('heading', { level: 2 })[0]?.textContent).toContain('drizzle');
});

const bodies = new Map(bodyPaths(catalog).map((path) => [path, read(path)]));
const search = createSearch(toEntries(catalog, bodies));

test.each(toEntries(catalog, bodies).map((e) => [e.id, e] as const))('search finds %s by name and by its text', (id, entry) => {
  expect(search(entry.name).slice(0, 3).map((e) => e.id)).toContain(id);
  expect(search(entry.fullName).map((e) => e.id)).toContain(id);
  // A phrase of plain words from the middle of the text.
  const lines = entry.body.split('\n').filter((l) => /^[A-Za-z][A-Za-z ,.'-]{40,}$/.test(l));
  const phrase = lines[Math.floor(lines.length / 2)] ?? entry.description.split(' ').slice(0, 8).join(' ');
  expect(search(phrase).slice(0, 3).map((e) => e.id)).toContain(id);
});

test('search: an empty query lists everything', () => expect(search(' ')).toHaveLength(catalog.plugins.length + catalog.artifacts.length));

test('routes keep a question mark inside the query', () => {
  expect(parseRoute('#/search?q=a%3Fb?c')).toMatchObject({ parts: ['search'], path: '/search' });
  expect(parseRoute('#/search?q=a%3Fb?c').query.get('q')).toBe('a?b?c');
});
