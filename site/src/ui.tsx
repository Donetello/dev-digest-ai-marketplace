import { useEffect, useRef, useState, type ReactNode } from 'react';
import { loadText, useLoad, type Load } from './data';
import { Markdown } from './markdown';
import { to } from './router';

/** Loading and failure look the same everywhere; `what` finishes the sentence "Could not load ...". */
export function Loaded<T>({ load, what, children }: { load: Load<T>; what: string; children: (value: T) => ReactNode }) {
  if (load.state === 'loading') return <p className="note" role="status">Loading {what}…</p>;
  if (load.state === 'failed') {
    return (
      <div className="note" role="alert">
        <p>Could not load {what}. Check your connection and try again.</p>
        <button type="button" onClick={load.retry}>Retry</button>
      </div>
    );
  }
  return children(load.value);
}

/** The text of a generated markdown file. If it fails, only this part of the page does. */
export function Body({ path, what }: { path: string; what: string }) {
  return <Loaded load={useLoad(path, loadText)} what={what}>{(source) => <Markdown source={source} dropTitle />}</Loaded>;
}

/** A command with a copy button. The command stays selectable, also when the clipboard is refused. */
export function Command({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [message, setMessage] = useState('');
  const code = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 4000);
    return () => clearTimeout(timer);
  }, [message]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Copied');
    } catch {
      if (code.current) window.getSelection()?.selectAllChildren(code.current);
      setMessage('The browser refused. The command is selected: copy it with the keyboard.');
    }
  };
  return (
    <div className="command">
      <code ref={code} tabIndex={0}>{text}</code>
      <button type="button" onClick={copy}>{label}</button>
      <span className="command-message" role="status">{message}</span>
    </div>
  );
}

export const Kind = ({ kind }: { kind: 'plugin' | 'skill' | 'agent' }) => <span className={`kind kind-${kind}`}>{kind}</span>;

/** "1 skill", "3 skills" */
export const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

export function NotFound({ what }: { what?: string }) {
  return (
    <>
      <h1 tabIndex={-1}>Not found</h1>
      <p>{what ? <>The catalog has nothing called <code>{what}</code>.</> : 'There is no page at this address.'}</p>
      <p><a href={to.home}>All plugins</a> or <a href={to.search()}>search the catalog</a></p>
    </>
  );
}
