// The sheet's own editors: an invalid value keeps the editor open with what was typed
// (Glide would close it and drop the text), and the table's search box has a name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { guardCommit } from '../dist/grid/editors/commitGuard.js';
import { buildColumnEditors } from '../dist/grid/editors/provideGridEditor.js';
import { ES_CELL_MESSAGES } from '../dist/model/gridModel.js';
import { DataTable } from '../dist/table/DataTable.js';

const col = (over) => ({ field: 'f', title: 'F', width: 100, kind: 'text', ...over });
const key = (k, shiftKey = false) => {
  const e = { key: k, shiftKey, prevented: false, stopped: false };
  e.preventDefault = () => { e.prevented = true; };
  e.stopPropagation = () => { e.stopped = true; };
  return e;
};

test('guardCommit: Enter or Tab with an invalid value is stopped and returns the error', () => {
  for (const k of ['Enter', 'Tab']) {
    const e = key(k);
    assert.equal(guardCommit(e, col({ kind: 'number' }), '12a', {}, ES_CELL_MESSAGES), ES_CELL_MESSAGES.notAnInteger);
    assert.equal(e.prevented, true);
    assert.equal(e.stopped, true);
  }
});

test('guardCommit: a valid value, Escape or Shift+Enter go through untouched', () => {
  const cases = [
    [key('Enter'), col({ kind: 'number' }), '12'],
    [key('Escape'), col({ kind: 'number' }), '12a'],
    [key('Enter', true), col(), 'two\nlines'],
    [key('ArrowDown'), col({ kind: 'date' }), 'nope'],
  ];
  for (const [e, c, text] of cases) {
    assert.equal(guardCommit(e, c, text, {}, ES_CELL_MESSAGES), null);
    assert.equal(e.prevented || e.stopped, false);
  }
});

test('guardCommit: an empty required cell and a bad date are stopped too', () => {
  assert.equal(guardCommit(key('Enter'), col({ required: true }), '  ', {}, ES_CELL_MESSAGES), ES_CELL_MESSAGES.required);
  assert.equal(guardCommit(key('Tab'), col({ kind: 'date' }), '31/02/2026', {}, ES_CELL_MESSAGES), ES_CELL_MESSAGES.invalidDate);
});

test('text, number, enum and date columns get the guarded editor; select keeps its own', () => {
  const editors = buildColumnEditors([col(), col({ kind: 'number' }), col({ kind: 'enum', values: ['a'] }), col({ kind: 'date' }), col({ kind: 'select', optionsKey: 'x' })]);
  for (const provided of editors.slice(0, 4)) assert.equal(typeof provided?.editor, 'function');
  assert.notEqual(editors[0].editor, editors[1].editor);
  assert.equal(typeof editors[4]?.editor, 'function');
});

test('DataTable: the search box is named by its placeholder', () => {
  const html = renderToStaticMarkup(h(DataTable, { data: [], columns: [], onSearch: () => {}, searchPlaceholder: 'Search rows' }));
  assert.match(html, /<input[^>]*aria-label="Search rows"/);
});
