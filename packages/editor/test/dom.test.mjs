// Mounted in a DOM (jsdom): the collaborative editor seeds the Y.Doc once
// synced and hands out its API; the markdown editor round-trips markdown; the
// plain-text editor edits the same document through the bridge.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
const { window } = dom;
for (const key of ['window', 'document', 'navigator', 'Node', 'Element', 'HTMLElement', 'HTMLImageElement', 'MutationObserver', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'DOMParser', 'Text', 'DocumentFragment', 'KeyboardEvent', 'MouseEvent', 'Event', 'CustomEvent', 'InputEvent', 'Window', 'ClipboardEvent', 'DragEvent', 'FocusEvent', 'UIEvent', 'Selection', 'Range']) {
  if (!(key in globalThis) || key === 'window' || key === 'document' || key === 'navigator') {
    Object.defineProperty(globalThis, key, { value: window[key], configurable: true, writable: true });
  }
}
// Milkdown's timers dispatch Node's CustomEvent on the global event target
// (window in a browser): a Node EventTarget accepts them.
const bus = new EventTarget();
for (const key of ['addEventListener', 'removeEventListener', 'dispatchEvent']) globalThis[key] = bus[key].bind(bus);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
const noRect = () => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0, toJSON() {} });
window.Range.prototype.getBoundingClientRect = noRect;
window.Range.prototype.getClientRects = () => [];
window.Element.prototype.scrollIntoView = () => {};

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { act } = React;
const Y = await import('yjs');
const { Awareness } = await import('y-protocols/awareness');
const { CollaborativeEditor, MarkdownEditor, PlainTextEditor, createMemoryStorage } = await import('../dist/index.js');
const h = React.createElement;
after(() => window.close());

const until = async (check, ms = 5000) => {
  const start = Date.now();
  while (!check()) {
    if (Date.now() - start > ms) throw new Error('timed out');
    await act(() => new Promise((r) => setTimeout(r, 20)));
  }
};

async function mount(element) {
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => root.render(element));
  return { container, root, unmount: () => act(async () => root.unmount()) };
}

test('CollaborativeEditor waits for synced, seeds initialMarkdown into the Y.Doc and hands out its API', async (t) => {
  const doc = new Y.Doc();
  // Awareness runs an interval: destroyed even when the test fails, or it never exits.
  const awareness = new Awareness(doc);
  t.after(() => awareness.destroy());
  let api = null;
  const props = { doc, awareness, initialMarkdown: '# Seeded\n\nhello\n', onReady: (a) => (api = a), spellcheck: false, storage: createMemoryStorage() };
  const view = await mount(h(CollaborativeEditor, { ...props, status: 'connecting' }));
  await act(() => new Promise((r) => setTimeout(r, 100)));
  assert.equal(api, null);
  assert.equal(doc.getXmlFragment('prosemirror').length, 0);

  await act(async () => view.root.render(h(CollaborativeEditor, { ...props, status: 'synced' })));
  await until(() => api !== null);
  assert.equal(api.getMarkdown(), '# Seeded\n\nhello\n');
  assert.ok(doc.getXmlFragment('prosemirror').length > 0);
  assert.match(view.container.querySelector('.ProseMirror').innerHTML, /<h1[^>]*>Seeded/);

  // A remote update reaches the editor.
  const other = new Y.Doc();
  Y.applyUpdate(other, Y.encodeStateAsUpdate(doc));
  other.getXmlFragment('prosemirror').get(1).insert(0, [new Y.XmlText('remote ')]);
  await act(async () => Y.applyUpdate(doc, Y.encodeStateAsUpdate(other, Y.encodeStateVector(doc))));
  assert.equal(api.getMarkdown(), '# Seeded\n\nremote hello\n');

  await view.unmount();
  assert.equal(api, null);
});

test('MarkdownEditor reads initialMarkdown and reports changes through onMarkdownChange and its API', async () => {
  let api = null;
  const changes = [];
  const view = await mount(h(MarkdownEditor, { initialMarkdown: 'one\n', onReady: (a) => (api = a), onMarkdownChange: (md) => changes.push(md), spellcheck: false, storage: createMemoryStorage() }));
  await until(() => api !== null);
  assert.equal(api.getMarkdown(), 'one\n');
  await act(async () => api.replace([{ from: 4, to: 4, slice: api.parse('x two').slice(2, 6) }]));
  await until(() => changes.length > 0);
  assert.equal(api.getMarkdown(), 'one two\n');
  assert.equal(changes.at(-1), 'one two\n');
  await view.unmount();
});

test('PlainTextEditor shows the markdown and pushes typing into the visual editor', async () => {
  let api = null;
  const view = await mount(h(MarkdownEditor, { initialMarkdown: '# Notes\n\nfirst\n', onReady: (a) => (api = a), spellcheck: false, storage: createMemoryStorage() }));
  await until(() => api !== null);
  const plain = await mount(h(PlainTextEditor, { bridge: api }));
  const { EditorView } = await import('@codemirror/view');
  const cm = EditorView.findFromDOM(plain.container.querySelector('.cm-editor'));
  assert.equal(cm.state.doc.toString(), '# Notes\n\nfirst\n');
  await act(async () => cm.dispatch({ changes: { from: cm.state.doc.length - 1, insert: ' and more' } }));
  await act(() => new Promise((r) => setTimeout(r, 200)));
  assert.equal(api.getMarkdown(), '# Notes\n\nfirst and more\n');
  await plain.unmount();
  await view.unmount();
});

test('the spellchecker underlines a misspelled word once its dictionary loads from dictionaryBaseUrl', async () => {
  const { readFileSync } = await import('node:fs');
  const { dirname, join } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const { createSpellcheck } = await import('../dist/index.js');
  const dir = dirname(fileURLToPath(import.meta.resolve('dictionary-es')));
  const urls = [];
  const spellcheck = createSpellcheck({
    storage: createMemoryStorage(),
    dictionaryBaseUrl: '/dicts',
    loadFile: async (url) => (urls.push(url), readFileSync(join(dir, url.split('/').pop()), 'utf8')),
  });
  const view = await mount(h(MarkdownEditor, { initialMarkdown: 'Un dia de sol\n', spellcheck, storage: createMemoryStorage() }));
  await until(() => view.container.querySelector('.ted-spell-error'), 10000);
  assert.deepEqual([...view.container.querySelectorAll('.ted-spell-error')].map((e) => e.textContent), ['dia']);
  assert.deepEqual(urls, ['/dicts/es/index.aff', '/dicts/es/index.dic']);
  // Turning it off clears the underline in the mounted editor.
  await act(async () => spellcheck.setEnabled(false));
  assert.equal(view.container.querySelector('.ted-spell-error'), null);
  await view.unmount();
});

// Rows of cell texts in the first markdown table, without the |---| separator.
// Milkdown writes an empty cell as `<br />`; read back as ''.
const tableCells = (md) =>
  md
    .split('\n')
    .filter((line) => line.startsWith('|') && !/^\|[\s:|-]+\|$/.test(line))
    .map((line) => line.slice(1, -1).split('|').map((cell) => cell.trim().replace(/^<br \/>$/, '')));

async function mountTable(markdown) {
  let api = null;
  const view = await mount(h(MarkdownEditor, { initialMarkdown: markdown, onReady: (a) => (api = a), spellcheck: false, storage: createMemoryStorage() }));
  await until(() => api !== null);
  const { editorViewCtx } = await import('@milkdown/kit/core');
  const { TextSelection } = await import('@milkdown/kit/prose/state');
  // Puts the cursor inside the text `text` and lets the toolbar see it.
  const placeCursor = async (text) => {
    await act(async () => {
      api.editor.action((ctx) => {
        const pmView = ctx.get(editorViewCtx);
        let target = null;
        pmView.state.doc.descendants((node, pos) => {
          if (target === null && node.isText && node.text === text) target = pos + 1;
        });
        pmView.dispatch(pmView.state.tr.setSelection(TextSelection.create(pmView.state.doc, target)));
      });
      document.dispatchEvent(new window.Event('selectionchange'));
    });
  };
  const button = (label) => view.container.querySelector(`button[aria-label="${label}"]`);
  const click = (label) => act(async () => button(label).click());
  return { view, api: () => api, placeCursor, button, click };
}

test('the toolbar adds a row below and a column to the right of the cell with the cursor, and only shows those buttons inside a table', async () => {
  const t = await mountTable('before\n\n| a | b |\n| - | - |\n| 1 | 2 |\n');
  await t.placeCursor('before');
  assert.equal(t.button('Add row below'), null);
  assert.equal(t.button('Add column to the right'), null);
  await t.placeCursor('1');
  await t.click('Add row below');
  assert.deepEqual(tableCells(t.api().getMarkdown()), [['a', 'b'], ['1', '2'], ['', '']]);
  await t.placeCursor('a');
  await t.click('Add column to the right');
  assert.deepEqual(tableCells(t.api().getMarkdown()), [['a', '', 'b'], ['1', '', '2'], ['', '', '']]);
  await t.view.unmount();
});

test('the toolbar deletes the row and the column of the cell with the cursor, but never the header row, the last body row or the last column', async () => {
  const t = await mountTable('| a | b |\n| - | - |\n| 1 | 2 |\n| 3 | 4 |\n');
  await t.placeCursor('a');
  assert.equal(t.button('Delete row').disabled, true);
  await t.placeCursor('3');
  await t.click('Delete row');
  assert.deepEqual(tableCells(t.api().getMarkdown()), [['a', 'b'], ['1', '2']]);
  await t.placeCursor('1');
  assert.equal(t.button('Delete row').disabled, true);
  await t.placeCursor('2');
  await t.click('Delete column');
  assert.deepEqual(tableCells(t.api().getMarkdown()), [['a'], ['1']]);
  await t.placeCursor('1');
  assert.equal(t.button('Delete column').disabled, true);
  await t.view.unmount();
});
