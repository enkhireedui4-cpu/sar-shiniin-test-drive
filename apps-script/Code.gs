const HEADERS = ['№', 'Бүртгүүлсэн', 'Нэр', 'Утас', 'Ирэх цаг', 'Эх сурвалж', 'Төрөл', 'Кампанит ажил', 'Контент', 'Хаанаас орсон', 'Залгасан', 'Тэмдэглэл'];

function doPost(e) {
  return reply_(register_(e.postData.contents));
}

function doGet() {
  return reply_({ ok: true });
}

function setup() {
  sheet_();
}

function register_(contents) {
  const lead = read_(contents);
  if (lead.field) return { ok: false, field: lead.field };

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false };

  try {
    const sheet = sheet_();
    const last = sheet.getLastRow();
    const rows = last > 1 ? sheet.getRange(2, 1, last - 1, 5).getValues() : [];
    const known = rows.find((row) => String(row[3]) === lead.phone);
    if (known) return { ok: true, duplicate: true, slot: String(known[4]) };

    const number = rows.reduce((max, row) => Math.max(max, Number(row[0]) || 0), 0) + 1;
    const time = Utilities.formatDate(new Date(), 'Asia/Ulaanbaatar', 'yyyy-MM-dd HH:mm:ss');
    const cells = [number, time, lead.name, lead.phone, lead.slot, lead.source, lead.medium, lead.campaign, lead.content, lead.referrer];
    const target = sheet.getRange(last + 1, 1, 1, cells.length);
    target.setValues([cells]);
    SpreadsheetApp.flush();

    const saved = target.getValues()[0];
    if (Number(saved[0]) !== number || String(saved[3]) !== lead.phone) return { ok: false };
    return { ok: true, slot: lead.slot };
  } catch (error) {
    console.error(error);
    return { ok: false };
  } finally {
    lock.releaseLock();
  }
}

function read_(contents) {
  let body;
  try {
    body = JSON.parse(contents) || {};
  } catch (error) {
    return { field: 'name' };
  }

  const name = text_(body.name, 60);
  const phone = String(body.phone || '').replace(/\D/g, '').replace(/^976(?=\d{8}$)/, '');
  const slot = text_(body.slot, 11);
  if (!/^\p{L}[\p{L}\p{M} .'-]{1,59}$/u.test(name)) return { field: 'name' };
  if (!/^[5-9]\d{7}$/.test(phone)) return { field: 'phone' };
  if (!/^\d\d:00–\d\d:00$/.test(slot)) return { field: 'slot' };

  return {
    name,
    phone,
    slot,
    source: text_(body.source, 150),
    medium: text_(body.medium, 150),
    campaign: text_(body.campaign, 150),
    content: text_(body.content, 150),
    referrer: text_(body.referrer, 300),
  };
}

function text_(value, max) {
  const text = String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
}

function sheet_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.getRange('B:J').setNumberFormat('@');
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function reply_(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
