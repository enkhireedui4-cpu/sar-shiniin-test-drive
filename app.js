(() => {
  const STORE = 'sar-shiniin-2027:';
  const TIMEOUT = 20000;
  const RETRY_WAITS = [1200, 3500];
  const RESEND_EVERY = 30000;
  const PHONE_LINK = '<a href="tel:+97689102070">8910-2070</a>';

  const $ = (id) => document.getElementById(id);
  const form = $('form');
  const done = $('done');
  const submit = $('submit');
  const notice = $('notice');
  const fields = { slot: form.querySelector('fieldset'), name: $('name'), phone: $('phone') };

  let sending = false;
  let attempted = false;
  let timer = 0;

  const store = {
    get(key) {
      try { return JSON.parse(localStorage.getItem(STORE + key)); } catch { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(STORE + key, JSON.stringify(value)); } catch {}
    },
    drop(key) {
      try { localStorage.removeItem(STORE + key); } catch {}
    },
  };

  const digits = (value) => {
    const all = value.replace(/\D/g, '');
    return (all.length > 8 && all.startsWith('976') ? all.slice(3) : all).slice(0, 8);
  };
  const spaced = (phone) => (phone.length > 4 ? `${phone.slice(0, 4)} ${phone.slice(4)}` : phone);

  const values = () => {
    const slot = form.querySelector('[name="slot"]:checked');
    return {
      slot: slot ? slot.value : '',
      name: fields.name.value.replace(/\s+/g, ' ').trim(),
      phone: digits(fields.phone.value),
    };
  };

  const rules = {
    slot: (v) => (v ? '' : 'Ирэх цагаа сонгоно уу.'),
    name: (v) => {
      if (!v) return 'Нэрээ оруулна уу.';
      return /^\p{L}[\p{L}\p{M} .'-]{1,59}$/u.test(v) ? '' : 'Нэрээ зөвхөн үсгээр оруулна уу.';
    },
    phone: (v) => (/^[5-9]\d{7}$/.test(v) ? '' : '8 оронтой утасны дугаараа оруулна уу.'),
  };

  const showError = (key, message) => {
    $(`${key}-error`).textContent = message;
    fields[key].setAttribute('aria-invalid', String(Boolean(message)));
  };

  const focusField = (key) => {
    const target = key === 'slot' ? form.querySelector('[name="slot"]') : fields[key];
    target.focus({ preventScroll: true });
    fields[key].scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  const check = () => {
    const current = values();
    const messages = Object.keys(rules).map((key) => [key, rules[key](current[key])]);
    messages.forEach(([key, message]) => showError(key, message));
    const wrong = messages.find(([, message]) => message);
    return wrong ? wrong[0] : '';
  };

  const setBusy = (busy, label = 'Бүртгүүлэх') => {
    submit.disabled = busy;
    submit.textContent = busy ? 'Илгээж байна…' : label;
  };

  const say = (html) => {
    notice.innerHTML = html;
    notice.hidden = !html;
  };

  const tracking = () => {
    const query = new URLSearchParams(location.search);
    const take = (key) => (query.get(key) || '').slice(0, 150);
    return {
      source: take('utm_source'),
      medium: take('utm_medium'),
      campaign: take('utm_campaign'),
      content: take('utm_content'),
      referrer: document.referrer.slice(0, 300),
    };
  };

  const post = async (lead) => {
    const abort = new AbortController();
    const limit = setTimeout(() => abort.abort(), TIMEOUT);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(lead),
        signal: abort.signal,
      });
      return await response.json();
    } catch {
      return { ok: false };
    } finally {
      clearTimeout(limit);
    }
  };

  const deliver = async (lead) => {
    for (let attempt = 0; ; attempt++) {
      const result = await post(lead);
      if (result.ok || result.field || attempt === RETRY_WAITS.length) return { ...result, attempt };
      await new Promise((resolve) => setTimeout(resolve, RETRY_WAITS[attempt]));
    }
  };

  const showDone = (slot, known) => {
    $('done-title').textContent = known ? 'Та бүртгүүлсэн байна' : 'Бүртгэгдлээ';
    $('done-slot').textContent = slot;
    form.hidden = true;
    done.hidden = false;
  };

  const send = async (lead, resend) => {
    if (sending) return;
    sending = true;
    clearTimeout(timer);
    store.set('waiting', lead);
    setBusy(true);
    const result = await deliver(lead);
    sending = false;
    setBusy(false);

    if (result.ok) {
      store.drop('waiting');
      store.set('done', result.slot);
      say('');
      showDone(result.slot, result.duplicate && !result.attempt && !resend);
      $('done-title').focus({ preventScroll: true });
      done.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    if (result.field) {
      store.drop('waiting');
      say('');
      showError(result.field, rules[result.field](''));
      focusField(result.field);
      return;
    }
    setBusy(false, 'Дахин илгээх');
    say(`Бүртгэл хараахан баталгаажаагүй байна. Мэдээлэл тань хадгалагдсан, автоматаар дахин илгээнэ. Яаралтай бол ${PHONE_LINK} руу залгана уу.`);
    timer = setTimeout(resendWaiting, RESEND_EVERY);
  };

  const resendWaiting = () => {
    const lead = store.get('waiting');
    if (lead) send(lead, true);
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (sending) return;
    attempted = true;
    say('');
    const wrong = check();
    if (wrong) focusField(wrong);
    else send({ ...values(), ...tracking() });
  });

  form.addEventListener('input', (event) => {
    if (event.target === fields.phone) {
      const text = spaced(digits(fields.phone.value));
      if (text !== fields.phone.value) fields.phone.value = text;
    }
    const key = event.target.name;
    if (attempted) showError(key, rules[key](values()[key]));
  });

  form.addEventListener('pointerdown', () => {
    fetch(form.action, { mode: 'no-cors' }).catch(() => {});
  }, { once: true });

  $('again').addEventListener('click', () => {
    store.drop('done');
    form.reset();
    attempted = false;
    done.hidden = true;
    form.hidden = false;
    fields.name.focus();
  });

  addEventListener('online', resendWaiting);
  addEventListener('pagehide', () => {
    const lead = store.get('waiting');
    if (lead) navigator.sendBeacon(form.action, JSON.stringify(lead));
  });

  const waiting = store.get('waiting');
  const registered = store.get('done');
  if (waiting) {
    fields.name.value = waiting.name;
    fields.phone.value = spaced(waiting.phone);
    form.querySelectorAll('[name="slot"]').forEach((input) => { input.checked = input.value === waiting.slot; });
    resendWaiting();
  } else if (registered) {
    showDone(registered, true);
  }
})();
