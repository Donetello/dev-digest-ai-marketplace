import DOMPurify from 'dompurify';
import { Marked } from 'marked';
import { useMemo, type MouseEvent } from 'react';

const escape = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const slug = (text: string) => text.toLowerCase().replace(/<[^>]*>|&[^;\s]+;/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-');

const marked = new Marked({
  gfm: true,
  renderer: {
    // One level down: the page has its own h1. The prefix keeps ids of a document apart from those of the page.
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens);
      const level = Math.min(depth + 1, 6);
      return `<h${level} id="doc-${escape(slug(html))}">${html}</h${level}>\n`;
    },
    // Images would be requests to somebody else's server: show a link instead.
    image: ({ href, text }) => `<a href="${escape(href)}">${escape(text || 'image')}</a>`,
    checkbox: ({ checked }) => (checked ? '☑ ' : '☐ '),
  },
});

const purifier = DOMPurify(window);
purifier.addHook('afterSanitizeAttributes', (node) => {
  if (node.id && !node.id.startsWith('doc-')) node.removeAttribute('id');
  if (node.tagName === 'A' && !node.getAttribute('href')?.startsWith('#')) node.setAttribute('rel', 'noopener noreferrer');
  if (node.tagName === 'PRE') node.setAttribute('tabindex', '0');
});

/** The only way from markdown to HTML. Everything the repository contains is treated as untrusted. */
export function renderMarkdown(source: string): string {
  return purifier.sanitize(marked.parse(source, { async: false }), {
    USE_PROFILES: { html: true },
    ALLOWED_URI_REGEXP: /^(?:https:|mailto:|#)/i,
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'select', 'textarea', 'dialog', 'img', 'picture', 'source', 'video', 'audio', 'track'],
    FORBID_ATTR: ['style', 'class', 'name', 'background', 'poster', 'srcset', 'src'],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  });
}

/** `#section` is a place in the document, not a route of this site. */
function scrollToSection(event: MouseEvent<HTMLDivElement>) {
  const href = event.target instanceof Element ? event.target.closest('a')?.getAttribute('href') : null;
  if (!href?.startsWith('#') || href.startsWith('#/')) return;
  event.preventDefault();
  let id = href.slice(1);
  try { id = decodeURIComponent(id); } catch { /* use it as it is */ }
  const heading = [...event.currentTarget.querySelectorAll<HTMLElement>('[id]')].find((e) => e.id === `doc-${id}`);
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  heading.scrollIntoView();
}

/** `dropTitle` removes the first heading when it only repeats the title of the page. */
export function Markdown({ source, dropTitle = false }: { source: string; dropTitle?: boolean }) {
  const html = useMemo(() => renderMarkdown(dropTitle ? source.replace(/^\s*# [^\n]*\n/, '') : source), [source, dropTitle]);
  return <div className="markdown" onClick={scrollToSection} dangerouslySetInnerHTML={{ __html: html }} />;
}
