// Admin view: manage orders and filament stock. Shown instead of the customer
// view when the logged-in account is an admin. The database rules only let
// admin accounts change these, so hiding the view is not the security layer.
// Wrapped in a function so its names don't clash with app.js.
window.Admin = (() => {
const appBox = document.getElementById('admin-app');
const ordersBox = document.getElementById('admin-orders');
const filter = document.getElementById('status-filter');
const filRows = document.getElementById('fil-rows');
const filAdd = document.getElementById('fil-add');
const filMsg = document.getElementById('fil-msg');
const statsBox = document.getElementById('admin-stats');

// Summary cards at the top of the admin view.
function renderStats() {
  const open = orders.filter(o => !['shipped', 'cancelled'].includes(o.status)).length;
  const toQuote = orders.filter(o => o.status === 'new' || o.status === 'countered').length;
  const toPrint = orders.filter(o => o.status === 'accepted').length;
  // Money owed: orders the customer accepted (or later) that are not paid yet.
  const unpaid = orders
    .filter(o => !o.paid && o.price !== null && !['new', 'quoted', 'countered', 'cancelled'].includes(o.status))
    .reduce((sum, o) => sum + Number(o.price), 0);
  // Lifetime earned: everything you have marked as paid (cancelled orders excluded).
  const earned = orders
    .filter(o => o.paid && o.price !== null && o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.price), 0);
  const low = filaments.filter(f => f.grams_left <= f.low_threshold).length;
  const card = (n, key, cls) => el('div', { class: 'stat ' + (cls || '') },
    el('strong', { text: String(n) }), el('span', { text: t(key) }));
  statsBox.replaceChildren(
    card(open, 'statOpen'),
    card(toQuote, 'statQuote', toQuote ? 'warn' : ''),
    card(toPrint, 'statAccepted', toPrint ? 'warn' : ''),
    card(fmtPrice(unpaid), 'statUnpaid'),
    card(fmtPrice(earned), 'statEarned', 'good'),
    card(low, 'statLow', low ? 'bad' : ''));
}

let orders = [];
let filaments = [];

// ---------- view tabs ----------
document.querySelectorAll('.tab[data-view]').forEach(tab => tab.addEventListener('click', () => {
  document.querySelectorAll('.tab[data-view]').forEach(x => {
    x.classList.toggle('active', x === tab);
    document.getElementById('view-' + x.dataset.view).hidden = x !== tab;
  });
  if (tab.dataset.view === 'test') renderTestAccounts();
}));

// ---------- test sign-up ----------
// Signs up a throwaway account at a Gmail "+" address (name+test123456@gmail.com).
// Gmail delivers it to your normal inbox, but Supabase treats it as a new
// person, so you receive the same confirmation email your family gets.
const testForm = document.getElementById('test-signup');
const testMsg = document.getElementById('test-msg');
const testList = document.getElementById('test-list');
let testClient = null;

async function myEmailParts() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user || !user.email) return null;
  const [local, domain] = user.email.toLowerCase().split('@');
  return { local, domain };
}

// Test accounts are the ones whose email starts with "<your name>+test" at your domain.
async function testAccounts() {
  const me = await myEmailParts();
  if (!me) return [];
  const { data } = await sb.from('profiles').select('id, email, created_at');
  return (data || []).filter(p => p.email &&
    p.email.endsWith('@' + me.domain) && p.email.split('@')[0].startsWith(me.local + '+test'));
}

async function renderTestAccounts() {
  const list = await testAccounts();
  testList.replaceChildren(...(list.length
    ? list.map(a => el('li', {}, el('strong', { text: a.email }), ' ', el('span', { class: 'muted', text: fmtDate(a.created_at) })))
    : [el('li', { class: 'muted', text: t('testNone') })]));
}

testForm.addEventListener('submit', async e => {
  e.preventDefault();
  const me = await myEmailParts();
  if (!me) return;
  const email = `${me.local}+test${Date.now().toString().slice(-6)}@${me.domain}`;
  const btn = testForm.querySelector('button[type=submit]');
  btn.disabled = true;
  showMsg(testMsg, t('sending'));
  // A second client that keeps its login in memory only, so creating the
  // test account never logs you out of your admin account.
  testClient = testClient || window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'sb-signup-test' }
  });
  const { data, error } = await testClient.auth.signUp({
    email,
    password: testForm.password.value,
    options: { data: { full_name: 'Test account' }, emailRedirectTo: location.origin + location.pathname }
  });
  btn.disabled = false;
  if (error) return showMsg(testMsg, authErrorText(error), 'err');
  testForm.reset();
  if (data.session) showMsg(testMsg, t('testNoEmail'), 'err');   // email confirmation is off
  else showMsg(testMsg, t('testSent').replace('{e}', email), 'ok');
  renderTestAccounts();
});

document.getElementById('test-delete').addEventListener('click', async e => {
  const list = await testAccounts();
  if (!list.length) return showMsg(testMsg, t('testNone'));
  if (!confirm(t('testDeleteConfirm').replace('{n}', list.length))) return;
  e.target.disabled = true;
  // Files first: the database is not allowed to delete stored files itself.
  for (const a of list) {
    const { data: files } = await sb.storage.from('models').list(a.id, { limit: 1000 });
    if (files && files.length) await sb.storage.from('models').remove(files.map(f => a.id + '/' + f.name));
  }
  const { data, error } = await sb.rpc('delete_test_accounts');
  e.target.disabled = false;
  if (error) return showMsg(testMsg, error.message, 'err');
  showMsg(testMsg, t('testDeleted').replace('{n}', data), 'ok');
  renderTestAccounts();
  loadOrders();   // their orders were deleted with them
});

// ---------- orders ----------
function renderFilter() {
  const keep = filter.value || 'open';
  filter.replaceChildren(
    el('option', { value: 'open', text: t('all') + ' − ' + t('status_shipped') + '/' + t('status_cancelled') }),
    el('option', { value: 'all', text: t('all') }),
    ...STATUSES.map(s => el('option', { value: s, text: t('status_' + s) }))
  );
  filter.value = keep;
}
filter.addEventListener('change', renderOrders);

async function loadOrders() {
  const { data, error } = await sb.from('orders')
    .select('*, profiles(full_name, email), filaments(name, material, color, color_hex)')
    .order('created_at', { ascending: false });
  if (error) { ordersBox.replaceChildren(el('p', { class: 'msg err', text: error.message })); return; }
  orders = data;
  renderOrders();
  renderStats();
}

function renderOrders() {
  const f = filter.value;
  const list = orders.filter(o =>
    f === 'all' ? true : f === 'open' ? !['shipped', 'cancelled'].includes(o.status) : o.status === f);
  ordersBox.replaceChildren();
  if (!list.length) { ordersBox.append(el('p', { class: 'muted', text: t('noOrders') })); return; }
  for (const o of list) ordersBox.append(orderCard(o));
}

function orderCard(o) {
  const p = o.profiles || {};
  let what;
  if (o.source_type === 'makerworld') {
    const href = /^https?:\/\//i.test(o.makerworld_url || '') ? o.makerworld_url : '#';
    what = el('a', { href, target: '_blank', rel: 'noopener', text: o.makerworld_url });
  } else if (o.source_type === 'file') {
    what = el('button', { type: 'button', class: 'ghost', text: '⬇ ' + t('download') + ' ' + (o.file_path || '').split('/').pop(),
      onclick: () => downloadFile(o.file_path) });
  } else {
    what = el('div', { class: 'desc', text: o.description });
  }

  const status = el('select', {}, ...STATUSES.map(s => el('option', { value: s, text: t('status_' + s) })));
  status.value = o.status;
  const price = el('input', { type: 'number', min: '0', step: '0.01', value: o.price ?? '' });
  const paid = el('input', { type: 'checkbox' });
  paid.checked = o.paid;
  const note = el('textarea', { rows: '2' });
  note.value = o.admin_note || '';
  const msg = el('span', { class: 'msg' });
  const calc = calcBox(o, price);

  // Delete this order for good (also its uploaded file and photo).
  const del = el('button', { type: 'button', class: 'ghost danger', text: t('deleteOrder'), onclick: async () => {
    if (!confirm(t('confirmDeleteOrder').replace('{n}', (o.profiles && o.profiles.full_name) || '?'))) return;
    del.disabled = true;
    // .select() returns the deleted row, so we know it really was deleted.
    const { data, error } = await sb.from('orders').delete().eq('id', o.id).select('id');
    if (error || !data || !data.length) {
      del.disabled = false;
      return showMsg(msg, error ? error.message : t('notDeleted'), 'err');
    }
    const files = [o.file_path, o.photo_path].filter(Boolean);
    if (files.length) await sb.storage.from('models').remove(files);
    orders = orders.filter(x => x !== o);
    renderOrders();
    renderStats();
  } });

  const save = el('button', { type: 'button', class: 'primary', text: t('save'), onclick: async () => {
    save.disabled = true;
    const upd = {
      status: status.value,
      price: price.value === '' ? null : Number(price.value),
      paid: paid.checked,
      admin_note: note.value.trim() || null,
      ...calc.read()
    };
    // Setting a price on a new order moves it to "quoted", so the customer
    // gets Accept / Decline buttons.
    if (upd.price !== null && upd.status === 'new') upd.status = 'quoted';
    // Answering a counter offer with a new price sends it back to the customer.
    if (o.status === 'countered' && upd.status === 'countered' && upd.price !== Number(o.price)) {
      upd.status = 'quoted';
      upd.counter_price = null;
    }
    const { error } = await sb.from('orders').update(upd).eq('id', o.id);
    save.disabled = false;
    if (error) return showMsg(msg, error.message, 'err');
    Object.assign(o, upd);
    status.value = o.status;
    showMsg(msg, t('saved'), 'ok');
    head.replaceChild(statusBadge(o.status), head.firstChild);
    renderStats();

    // Ready or Delivered with grams entered: subtract from the spools (once).
    if (['done', 'shipped'].includes(o.status) && o.grams_by_filament && !o.stock_deducted) {
      const r = await sb.rpc('deduct_stock', { order_id: o.id });
      if (r.error) return showMsg(msg, r.error.message, 'err');
      o.stock_deducted = true;
      await loadFilaments();   // also re-renders this card with the new stock note
    }
  } });

  const fil = o.filaments;
  const head = el('div', { class: 'order-head' },
    statusBadge(o.status),
    el('strong', { text: p.full_name || '?' }),
    el('span', { class: 'muted', text: p.email || '' }),
    el('span', { class: 'muted', text: fmtDate(o.created_at) }));

  // Customer suggested a different price: one click accepts it.
  const counterBox = o.status === 'countered' ? el('div', { class: 'quote' },
    el('div', {}, el('strong', { text: t('counterOffer') + ': ' + fmtPrice(o.counter_price) }),
      el('span', { class: 'muted', text: '  (' + t('price') + ': ' + fmtPrice(o.price) + ')' })),
    el('div', { class: 'actions' },
      el('button', { type: 'button', class: 'primary', text: t('acceptCounter'), onclick: async e => {
        e.target.disabled = true;
        const upd = { price: o.counter_price, status: 'accepted', counter_price: null };
        const { error } = await sb.from('orders').update(upd).eq('id', o.id);
        if (error) { e.target.disabled = false; return alert(error.message); }
        Object.assign(o, upd);
        renderOrders();
        renderStats();
      } }))) : null;

  return el('div', { class: 'order' },
    head,
    counterBox,
    what,
    o.source_type === 'file' ? previewButton(o.file_path) : null,
    el('div', { class: 'muted with-spool' }, ...filamentsLine(o, filaments)),
    o.color_notes ? el('div', { class: 'colors-box', text: t('colorsLabel') + ': ' + o.color_notes }) : null,
    el('div', { class: 'muted', text: [t('settings') + ': ' + settingsText(o, 'yourChoice'),
      t('quantity') + ': ' + o.quantity].join(' · ') }),
    el('div', { class: 'details', text: orderDetails(o) }),
    o.notes ? el('div', { class: 'desc', text: t('notes') + ': ' + o.notes }) : null,
    calc.box,
    photoBox(o),
    el('div', { class: 'row' },
      el('label', {}, el('span', { text: 'Status' }), status),
      el('label', {}, el('span', { text: t('price') + ' (' + cfg.CURRENCY + ')' }), price),
      el('label', { class: 'check' }, paid, el('span', { text: t('paid') }))),
    el('label', {}, el('span', { text: t('adminNote') }), note),
    el('div', { class: 'actions' }, save, del, msg));
}

// Price calculator: grams per filament + hours -> suggested price.
// The grams are saved with the order and later subtracted from stock.
function calcBox(o, priceInput) {
  const P = cfg.PRICING;
  const list = orderFilaments(o, filaments);
  const saved = o.grams_by_filament || {};
  const grams = list.map(f => {
    const inp = el('input', { type: 'number', min: '0', step: '1', value: saved[f.id] ?? '', placeholder: 'g' });
    if (o.stock_deducted) inp.disabled = true;   // already taken from stock
    return { f, inp };
  });
  const hours = el('input', { type: 'number', min: '0', step: '0.1', value: o.print_hours ?? '', placeholder: 'h' });
  const out = el('strong', { text: '—' });
  let suggestion = null;

  function update() {
    const g = grams.reduce((s, x) => s + (Number(x.inp.value) || 0), 0);
    const h = Number(hours.value) || 0;
    if (!g && !h) { suggestion = null; out.textContent = '—'; return; }
    const raw = P.baseFee + g * P.perGram + h * P.perHour;
    suggestion = Math.ceil(raw / P.roundTo) * P.roundTo;
    out.textContent = fmtPrice(suggestion) + '  (' + Math.round(g) + ' g · ' + h + ' h)';
  }
  [...grams.map(x => x.inp), hours].forEach(i => i.addEventListener('input', update));
  update();

  const stockNote = el('div', { class: 'muted small', text:
    o.stock_deducted ? t('stockDone') : list.length ? t('stockPending') : t('stockNoGrams') });

  const box = el('details', { class: 'calc', open: o.status === 'new' || o.status === 'countered' ? true : null },
    el('summary', { text: '🧮 ' + t('calc') }),
    el('div', { class: 'row' },
      ...grams.map(({ f, inp }) => el('label', {},
        el('span', { class: 'with-spool' }, spool(f.color_hex, true), t('gramsFor') + ' · ' + f.color), inp)),
      el('label', {}, el('span', { text: t('hours') }), hours)),
    el('div', { class: 'actions' },
      el('span', { text: t('suggested') + ': ' }), out,
      el('button', { type: 'button', class: 'ghost', text: t('usePrice'),
        onclick: () => { if (suggestion !== null) priceInput.value = suggestion.toFixed(2); } })),
    stockNote);

  return {
    box,
    read() {
      const map = {};
      for (const { f, inp } of grams) if (inp.value !== '') map[f.id] = Math.max(0, Math.round(Number(inp.value)));
      const r = { print_hours: hours.value === '' ? null : Math.max(0, Number(hours.value)) };
      if (!o.stock_deducted) r.grams_by_filament = Object.keys(map).length ? map : null;
      return r;
    }
  };
}

// Show the finished-print photo, or let you upload one.
function photoBox(o) {
  const input = el('input', { type: 'file', accept: 'image/*' });
  const msg = el('span', { class: 'msg' });
  const btn = el('button', { type: 'button', class: 'ghost', text: '📷 ' + t('uploadPhoto'), onclick: () => input.click() });
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    btn.disabled = true;
    showMsg(msg, '…');
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    // Stored in the customer's folder so they can open it.
    const path = `${o.user_id}/photo-${Date.now()}.${ext}`;
    const up = await sb.storage.from('models').upload(path, file, { contentType: file.type || 'image/jpeg' });
    if (up.error) { btn.disabled = false; return showMsg(msg, up.error.message, 'err'); }
    const { error } = await sb.from('orders').update({ photo_path: path }).eq('id', o.id);
    btn.disabled = false;
    if (error) return showMsg(msg, error.message, 'err');
    if (o.photo_path) sb.storage.from('models').remove([o.photo_path]);   // replace the old one
    o.photo_path = path;
    renderOrders();
  });
  return el('div', { class: 'photo-admin' }, photoView(o.photo_path), el('div', { class: 'actions' }, btn, msg));
}

async function downloadFile(path) {
  // Signed link valid for 10 minutes; the bucket itself is private.
  const { data, error } = await sb.storage.from('models').createSignedUrl(path, 600, { download: true });
  if (error) return alert(error.message);
  window.open(data.signedUrl, '_blank');
}

// ---------- filaments ----------

// Bar showing how full the spool is, assuming a standard 1 kg spool.
function stockBar(f) {
  const pct = Math.min(100, Math.round(f.grams_left / 10));
  const fill = el('span');
  fill.style.width = pct + '%';
  fill.style.background = f.color_hex || '#888888';
  return el('div', { class: 'bar', title: pct + '%' }, fill);
}
async function loadFilaments() {
  const { data, error } = await sb.from('filaments').select('*').order('material').order('color');
  if (error) return showMsg(filMsg, error.message, 'err');
  filaments = data;
  renderFilaments();
  renderOrders();   // orders show filament names, which need this list
  renderStats();
}

function renderFilaments() {
  filRows.replaceChildren();
  for (const f of filaments) {
    const hex = el('input', { type: 'color', value: f.color_hex || '#888888' });
    const name = el('input', { value: f.name });
    const material = el('input', { value: f.material, size: '6' });
    const color = el('input', { value: f.color, size: '8' });
    const grams = el('input', { type: 'number', min: '0', value: f.grams_left });
    const low = el('input', { type: 'number', min: '0', value: f.low_threshold });
    const avail = el('input', { type: 'checkbox' });
    avail.checked = f.available;
    const isLow = f.grams_left <= f.low_threshold;

    const save = el('button', { type: 'button', class: 'primary', text: t('save'), onclick: async () => {
      const upd = {
        name: name.value.trim(), material: material.value.trim(), color: color.value.trim(),
        color_hex: hex.value, grams_left: Math.max(0, Number(grams.value) || 0),
        low_threshold: Math.max(0, Number(low.value) || 0), available: avail.checked
      };
      const { error } = await sb.from('filaments').update(upd).eq('id', f.id);
      if (error) return showMsg(filMsg, error.message, 'err');
      Object.assign(f, upd);
      showMsg(filMsg, t('saved'), 'ok');
      renderFilaments();
      renderStats();
    } });
    const del = el('button', { type: 'button', class: 'ghost', text: t('delete'), onclick: async () => {
      if (!confirm(t('confirmDelete'))) return;
      const { error } = await sb.from('filaments').delete().eq('id', f.id);
      if (error) return showMsg(filMsg, error.message, 'err');
      filaments = filaments.filter(x => x !== f);
      renderFilaments();
      renderStats();
    } });

    filRows.append(el('tr', { class: isLow ? 'low' : '' },
      el('td', {}, hex), el('td', {}, name), el('td', {}, material),
      el('td', {}, color),
      el('td', {},
        el('div', { class: 'grams' }, grams, isLow ? el('span', { class: 'badge s-low', text: t('low') }) : null),
        stockBar(f)),
      el('td', {}, low), el('td', {}, avail), el('td', {}, save, del)));
  }
}

filAdd.addEventListener('submit', async e => {
  e.preventDefault();
  const row = {
    name: filAdd.name.value.trim(), material: filAdd.material.value.trim(),
    color: filAdd.color.value.trim(), color_hex: filAdd.color_hex.value,
    grams_left: Math.max(0, Number(filAdd.grams_left.value) || 0)
  };
  const { error } = await sb.from('filaments').insert(row);
  if (error) return showMsg(filMsg, error.message, 'err');
  filAdd.reset();
  showMsg(filMsg, t('saved'), 'ok');
  loadFilaments();
});

// Delete the orders (and uploaded files) placed from your own admin account
// with "View as customer". Other people's orders are never touched.
document.getElementById('clear-test').addEventListener('click', async e => {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return;
  const mine = orders.filter(o => o.user_id === user.id);
  if (!mine.length) return alert(t('clearNone'));
  if (!confirm(t('clearConfirm').replace('{n}', mine.length))) return;

  e.target.disabled = true;
  // Files live in a folder named after the user id.
  const { data: files } = await sb.storage.from('models').list(user.id, { limit: 1000 });
  if (files && files.length) {
    await sb.storage.from('models').remove(files.map(f => user.id + '/' + f.name));
  }
  const { error } = await sb.from('orders').delete().eq('user_id', user.id);
  e.target.disabled = false;
  if (error) return alert(error.message);
  orders = orders.filter(o => o.user_id !== user.id);
  renderOrders();
  renderStats();
  alert(t('clearDone').replace('{n}', mine.length));
});

return {
  async start() {
    appBox.hidden = false;
    renderFilter();
    await Promise.all([loadOrders(), loadFilaments()]);
  },
  stop() {
    appBox.hidden = true;
    orders = [];
    filaments = [];
    ordersBox.replaceChildren();
    filRows.replaceChildren();
  },
  rerender() {
    if (appBox.hidden) return;
    renderFilter(); renderOrders(); renderFilaments();
  }
};
})();
