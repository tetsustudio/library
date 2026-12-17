// The published shape: token theme mapping, server-renderable table/view,
// 'use client' banners kept, shipped CSS, and no app or Next coupling.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { themeFromTokens, errorCellTheme, toRgb } from '../dist/theme/tokenTheme.js';
import { DataTable } from '../dist/table/DataTable.js';
import { DataView, ES_VIEW_LABELS } from '../dist/view/DataView.js';
import { ES_TABLE_LABELS } from '../dist/table/labels.js';

const dist = new URL('../dist/', import.meta.url).pathname;
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));

test('themeFromTokens maps tokens to plain rgb Glide colors', () => {
  const theme = themeFromTokens({
    colors: {
      '--background': [255, 255, 255, 1], '--foreground': [0, 0, 0, 1], '--surface': [250, 250, 250, 1],
      '--border': [224, 224, 224, 1], '--brand': [59, 130, 246, 1], '--brand-foreground': [255, 255, 255, 1],
      '--muted-foreground': [115, 115, 115, 1],
    },
    fontSans: 'Inter, sans-serif',
  });
  assert.equal(theme.bgCell, 'rgb(255, 255, 255)');
  assert.equal(theme.bgHeader, 'rgb(250, 250, 250)');
  assert.equal(theme.textDark, 'rgb(0, 0, 0)');
  assert.equal(theme.textMedium, 'rgb(115, 115, 115)');
  assert.equal(theme.borderColor, 'rgb(224, 224, 224)');
  assert.equal(theme.accentColor, 'rgb(59, 130, 246)');
  assert.equal(theme.accentFg, 'rgb(255, 255, 255)');
  assert.equal(theme.accentLight, 'rgba(59, 130, 246, 0.15)');
  assert.equal(theme.fontFamily, 'Inter, sans-serif');
  assert.deepEqual(themeFromTokens({ colors: {} }), {});
});

test('error cells mix the destructive tone into the background', () => {
  assert.deepEqual(errorCellTheme({ colors: { '--background': [255, 255, 255, 1], '--destructive': [239, 68, 68, 1] } }), { bgCell: 'rgb(252, 225, 225)' });
});

test('toRgb reads hex, rgb and oklch', () => {
  assert.deepEqual(toRgb('#f97316'), [249, 115, 22]);
  assert.deepEqual(toRgb('#fff'), [255, 255, 255]);
  assert.deepEqual(toRgb('rgb(1, 2, 3)'), [1, 2, 3]);
  const white = toRgb('oklch(1 0 0)');
  white.forEach((v) => assert.ok(Math.abs(v - 255) <= 1));
  assert.equal(toRgb('nope'), null);
});

test('DataTable renders rows, actions and the empty state on the server', () => {
  const columns = [{ header: 'Nombre', accessor: 'name' }];
  const html = renderToStaticMarkup(h(DataTable, { data: [{ id: 1, name: 'Molino' }], columns, onDelete: () => {} }));
  assert.match(html, /<th[^>]*>Nombre<\/th>/);
  assert.match(html, /<td[^>]*>Molino<\/td>/);
  assert.match(html, /aria-label="Delete"/);
  const empty = renderToStaticMarkup(h(DataTable, { data: [], columns, emptyText: 'Sin proveedores' }));
  assert.match(empty, /Sin proveedores/);
});

test('DataView mounts only the active view and marks it', () => {
  const html = renderToStaticMarkup(h(DataView, { view: 'sheet', onViewChange: () => {}, table: h('p', null, 'TABLE'), sheet: h('p', null, 'SHEET') }));
  assert.match(html, /SHEET/);
  assert.doesNotMatch(html, /TABLE/);
  assert.match(html, /aria-checked="true"[^>]*>Sheet</);
});

test('DataView: views locks an instance to one view or both', () => {
  const parts = { table: h('p', null, 'TABLE'), sheet: h('p', null, 'SHEET') };
  const both = renderToStaticMarkup(h(DataView, { ...parts }));
  assert.match(both, /role="radiogroup"/);
  assert.match(both, /aria-label="View"/);
  assert.match(both, /TABLE/, 'without view it starts on the first allowed one');
  const tableOnly = renderToStaticMarkup(h(DataView, { ...parts, views: ['table'], view: 'sheet' }));
  assert.doesNotMatch(tableOnly, /role="radiogroup"/, 'one view: no switch');
  assert.match(tableOnly, /TABLE/, 'a view outside the lock falls back to an allowed one');
  assert.doesNotMatch(tableOnly, /SHEET/);
  const sheetOnly = renderToStaticMarkup(h(DataView, { ...parts, views: ['sheet'] }));
  assert.match(sheetOnly, /SHEET/);
  assert.doesNotMatch(sheetOnly, /radiogroup|TABLE/);
});

test('DataView and DataTable take the Spanish labels', () => {
  const html = renderToStaticMarkup(h(DataView, { view: 'sheet', labels: ES_VIEW_LABELS, table: null, sheet: null }));
  assert.match(html, /aria-label="Vista"/);
  assert.match(html, /aria-checked="true"[^>]*>Planilla</);
  const columns = [{ header: 'Nombre', accessor: 'name' }];
  const table = renderToStaticMarkup(h(DataTable, { data: [{ id: 'u-1', name: 'Molino' }], columns, onDelete: () => {}, labels: ES_TABLE_LABELS }));
  assert.match(table, /aria-label="Eliminar"/);
  assert.match(renderToStaticMarkup(h(DataTable, { data: [{ id: 'u-1', name: 'Molino' }], columns, onDelete: () => {} })), /aria-label="Delete"/);
});

test("component entry files keep their 'use client' banner", () => {
  for (const f of ['index.js', 'grid/DataGrid.js', 'grid/GridSheet.js', 'table/DataTable.js', 'view/DataView.js', 'theme/useTokenTheme.js']) {
    assert.match(readFileSync(join(dist, f), 'utf8'), /^['"]use client['"];/, f);
  }
});

test('no next/*, import.meta.env or app imports in the output', () => {
  for (const f of files(dist).filter((p) => p.endsWith('.js'))) {
    const src = readFileSync(f, 'utf8');
    assert.doesNotMatch(src, /from ['"]next\//, f);
    assert.doesNotMatch(src, /import\.meta\.env/, f);
    const specifiers = [...src.matchAll(/from ['"]([^'"]+)['"]/g)].map((m) => m[1]);
    for (const s of specifiers) {
      assert.ok(s.startsWith('.') || ['react', 'react/jsx-runtime', 'react-dom', 'zustand', '@glideapps/glide-data-grid'].includes(s), `${f}: ${s}`);
    }
  }
});

test('styles.css ships Glide CSS and the token-driven classes', () => {
  const css = readFileSync(join(dist, 'styles.css'), 'utf8');
  assert.match(css, /\.gdg-/);
  assert.match(css, /\.tds-grid\b/);
  assert.match(css, /var\(--brand/);
});

test('GridSheet server-renders its frame without touching window', async () => {
  const { renderToString } = await import('react-dom/server');
  const { createGridStore, GridSheet } = await import('../dist/index.js');
  const columns = [{ field: 'name', title: 'Nombre', width: 100, kind: 'text' }];
  const store = createGridStore({
    columns, emptyOptions: {}, rowFromApi: (r) => ({ key: String(r.id), id: r.id, version: r.version, values: r }),
    transport: { fetchAll: async () => ({ rows: [], options: {} }), patch: async () => {}, batch: async () => ({ results: [] }) },
  });
  const html = renderToString(h(GridSheet, { store, scopeId: 1, columns }));
  assert.match(html, /class="tds-grid"/);
  assert.match(html, /All changes saved/);
  const { ES_GRID_LABELS } = await import('../dist/index.js');
  const es = renderToString(h(GridSheet, { store, scopeId: 'tenant-a', columns, labels: ES_GRID_LABELS }));
  assert.match(es, /Todos los cambios guardados/);
});

// UX/UI review part 3, F15: on a narrow container the rows stack as label/value cards
// instead of scrolling sideways; the table keeps its roles when CSS changes its display.
test('DataTable stacks its rows on narrow containers, each cell labeled by its column', () => {
  const columns = [
    { header: 'Name', accessor: 'name' },
    { header: h('span', null, 'Unit'), label: 'Unit', accessor: 'unit' },
    { header: h('span', null, 'Icon'), accessor: 'icon' },
  ];
  const html = renderToStaticMarkup(h(DataTable, { data: [{ id: 1, name: 'Molino', unit: 'kg', icon: 'x' }], columns, onDelete: () => {} }));
  assert.match(html, /class="tds-table tds-table--stack/);
  assert.match(html, /<td[^>]*data-label="Name"[^>]*>Molino<\/td>/);
  assert.match(html, /<td[^>]*data-label="Unit"[^>]*>kg<\/td>/);
  assert.match(html, /<td(?![^>]*data-label)[^>]*>x<\/td>/);
  assert.match(html, /<table[^>]*role="table"/);
  assert.match(html, /<tr[^>]*role="row"/);
  assert.match(html, /<th[^>]*role="columnheader"/);
  assert.match(html, /<td[^>]*role="cell"/);
  const wide = renderToStaticMarkup(h(DataTable, { data: [{ id: 1, name: 'Molino' }], columns: [columns[0]], stack: false }));
  assert.doesNotMatch(wide, /tds-table--stack/);
  const css = readFileSync(join(dist, 'styles.css'), 'utf8');
  assert.match(css, /container(-type)?:[^;]*inline-size/);
  assert.match(css, /@container[^{]*\(max-width:\s*\d+px\)\s*\{[^@]*\.tds-table--stack/);
  assert.match(css, /content:\s*attr\(data-label\)/);
});
