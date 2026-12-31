import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBackend } from './sheet.mjs';

const lead = { name: 'Төгсөө', phone: '99112233', slot: '13:00–15:00' };

test('writes a lead under Mongolian headers and numbers it', () => {
  const backend = createBackend();
  assert.deepEqual(backend.post({ ...lead, source: 'facebook', referrer: 'https://l.facebook.com/' }), { ok: true, slot: lead.slot });
  assert.equal(backend.state.rows[0][3], 'Утас');
  const [row] = backend.leads();
  assert.equal(row[0], 1);
  assert.deepEqual(row.slice(2, 6), ['Төгсөө', '99112233', '13:00–15:00', 'facebook']);
  assert.equal(row[9], 'https://l.facebook.com/');
});

test('one phone gets one row and its first arrival time', () => {
  const backend = createBackend();
  backend.post(lead);
  assert.deepEqual(backend.post({ ...lead, phone: '+976 9911-2233', slot: '11:00–13:00' }), { ok: true, duplicate: true, slot: '13:00–15:00' });
  assert.equal(backend.leads().length, 1);
});

test('numbers keep growing after a row is deleted', () => {
  const backend = createBackend();
  ['99112231', '99112232', '99112233'].forEach((phone) => backend.post({ ...lead, phone }));
  backend.state.rows.splice(1, 1);
  backend.post({ ...lead, phone: '99112234' });
  assert.deepEqual(backend.leads().map((row) => row[0]), [2, 3, 4]);
});

test('names the wrong field and stores nothing', () => {
  const backend = createBackend();
  assert.equal(backend.post({ ...lead, name: '=1+1' }).field, 'name');
  assert.equal(backend.post({ ...lead, phone: '12345678' }).field, 'phone');
  assert.equal(backend.post({ ...lead, slot: 'маргааш' }).field, 'slot');
  assert.equal(backend.post('not json').ok, false);
  assert.equal(backend.leads().length, 0);
});

test('tracking text cannot become a formula', () => {
  const backend = createBackend();
  backend.post({ ...lead, campaign: '=IMPORTXML("x")' });
  assert.equal(backend.leads()[0][7], '\'=IMPORTXML("x")');
});

test('never confirms a lead that was not stored', () => {
  for (const mode of ['fail', 'lost', 'busy']) {
    const backend = createBackend();
    backend.post(lead);
    backend.state.mode = mode;
    assert.deepEqual(backend.post({ ...lead, phone: '88112233' }), { ok: false }, mode);
  }
});
