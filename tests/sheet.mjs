import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export function createBackend() {
  const state = { mode: 'ok', rows: [] };
  const range = (row, column, height, width) => ({
    getValues: () => Array.from({ length: height }, (_, y) =>
      Array.from({ length: width }, (_, x) => state.rows[row - 1 + y]?.[column - 1 + x] ?? '')),
    setValues(values) {
      if (state.mode === 'fail') throw new Error('Sheets unavailable');
      if (state.mode === 'lost' && state.rows.length) return this;
      values.forEach((cells, y) => { state.rows[row - 1 + y] = [...cells]; });
      return this;
    },
    setNumberFormat() { return this; },
    setFontWeight() { return this; },
  });
  const sheet = { getLastRow: () => state.rows.length, getRange: range, setFrozenRows() {} };
  const context = vm.createContext({
    console: { error() {} },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheets: () => [sheet] }), flush() {} },
    LockService: { getScriptLock: () => ({ tryLock: () => state.mode !== 'busy', releaseLock() {} }) },
    Utilities: { formatDate: (date) => date.toISOString().slice(0, 19).replace('T', ' ') },
    ContentService: { MimeType: {}, createTextOutput: (body) => ({ body, setMimeType() { return this; } }) },
  });
  vm.runInContext(readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8'), context);
  return {
    state,
    leads: () => state.rows.slice(1),
    post: (body) => JSON.parse(context.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } }).body),
  };
}
