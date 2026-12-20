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
  document.querySelectorAll('.tab[data-view]').forEach(x => x.classList.toggle('active', x === tab));
  document.getElementById('view-orders').hidden = tab.dataset.view !== 'orders';
  document.getElementById('view-filaments').hidden = tab.dataset.view !== 'filaments';
}));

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

  const save = el('button', { type: 'button', class: 'primary', text: t('save'), onclick: async () => {
    save.disabled = true;
    const upd = {
      status: status.value,
      price: price.value === '' ? null : Number(price.value),
      paid: paid.checked,
      admin_note: note.value.trim() || null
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
    el('div', { class: 'muted' },
      fil ? spool(fil.color_hex, true) : null,
      [filamentLabel(fil),
        t('infill') + ': ' + (o.infill !== null ? o.infill + '%' : t('yourChoice')),
        t('layer') + ': ' + (o.layer_height !== null ? o.layer_height + ' mm' : t('yourChoice')),
        t('quantity') + ': ' + o.quantity].join(' · ')),
    el('div', { class: 'details', text: orderDetails(o) }),
    o.notes ? el('div', { class: 'desc', text: t('notes') + ': ' + o.notes }) : null,
    el('div', { class: 'row' },
      el('label', {}, el('span', { text: 'Status' }), status),
      el('label', {}, el('span', { text: t('price') + ' (' + cfg.CURRENCY + ')' }), price),
      el('label', { class: 'check' }, paid, el('span', { text: t('paid') }))),
    el('label', {}, el('span', { text: t('adminNote') }), note),
    el('div', { class: 'actions' }, save, msg));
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
