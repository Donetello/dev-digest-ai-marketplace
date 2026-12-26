import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { Markdown, renderMarkdown } from '../src/markdown';

afterEach(cleanup);

const html = (source: string) => {
  const box = document.createElement('div');
  box.innerHTML = renderMarkdown(source);
  return box;
};

test.each([
  ['an event handler', '<img src=x onerror=alert(1)>'],
  ['an event handler on an allowed tag', '<b onclick="alert(1)">x</b>'],
  ['a script', '<script>alert(1)</script>'],
  ['a javascript: link', '[x](javascript:alert(1))'],
  ['a javascript: link with a trick', '<a href="java&#10;script:alert(1)">x</a>'],
  ['a data: link', '[x](data:text/html,<script>alert(1)</script>)'],
  ['an svg', '<svg onload=alert(1)><a xlink:href="javascript:alert(1)">x</a></svg>'],
  ['a frame', '<iframe src="https://example.org"></iframe>'],
  ['a style', '<style>body{display:none}</style><p style="position:fixed">x</p>'],
  ['a form', '<form action="https://example.org"><input name="q"><button>x</button></form>'],
  ['a picture from elsewhere', '![x](https://example.org/x.png)'],
  ['classes and ids of the page', '<p class="command" id="main">x</p>'],
  ['an escape from an image text', '![a"><script>alert(1)</script>](https://example.org/x.png)'],
])('removes %s', (_, source) => {
  const box = html(source);
  expect(box.querySelector('script, iframe, style, form, input, button, img, svg, [style], [class], [id]')).toBeNull();
  for (const element of box.querySelectorAll('*')) {
    for (const { name, value } of element.attributes) {
      expect(name).not.toMatch(/^on/);
      if (name === 'href') expect(value).toMatch(/^(https:|mailto:|#)/);
    }
  }
});

test('keeps ordinary markdown and marks external links', () => {
  const box = html('## Use\n\n| a | b |\n|---|--:|\n| 1 | 2 |\n\n- [x] done\n\n[out](https://example.org) [in](#use)\n\n```bash\nls <dir>\n```');
  expect(box.querySelector('h3')?.id).toBe('doc-use');
  expect(box.querySelectorAll('td')).toHaveLength(2);
  expect(box.textContent).toContain('☑ done');
  expect(box.querySelector('pre')?.textContent).toBe('ls <dir>\n');
  const [out, inside] = box.querySelectorAll('a');
  expect(out?.getAttribute('rel')).toBe('noopener noreferrer');
  expect(inside?.hasAttribute('rel')).toBe(false);
});

test('a link to a section moves there and leaves the route alone', () => {
  window.location.hash = '#/plugin/x';
  Element.prototype.scrollIntoView = vi.fn();
  render(<Markdown source={'[go](#the-end)\n\n## The end'} />);
  fireEvent.click(screen.getByText('go'));
  expect(document.activeElement?.textContent).toBe('The end');
  expect(window.location.hash).toBe('#/plugin/x');
});
