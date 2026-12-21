// Customer page: place orders and follow their status.
const appBox = document.getElementById('app');
const orderForm = document.getElementById('order-form');
const orderMsg = document.getElementById('order-msg');
const ordersBox = document.getElementById('orders');
const filGrid = document.getElementById('fil-grid');
const MAX_FILE = 50 * 1024 * 1024;

let user = null;
let filaments = [];
let orders = [];

// Show only the input that matches the chosen source type.
orderForm.querySelectorAll('input[name=source]').forEach(r => r.addEventListener('change', () => {
  orderForm.querySelectorAll('[data-src]').forEach(n => { n.hidden = n.dataset.src !== orderForm.source.value; });
}));

// Show the width/depth/height boxes only for "custom size".
const sizeBox = document.getElementById('size-custom');
const sizeHint = document.getElementById('size-hint');
function updateSizeMode() {
  const custom = orderForm.sizeMode.value === 'custom';
  sizeBox.hidden = !custom;
  sizeHint.hidden = !custom;
}
orderForm.querySelectorAll('input[name=sizeMode]').forEach(r => r.addEventListener('change', updateSizeMode));
// Print style: a preset fills infill + layer height; "custom" shows the dropdowns.
const customBox = document.getElementById('custom-settings');
function updateProfile() { customBox.hidden = orderForm.profile.value !== 'custom'; }
orderForm.querySelectorAll('input[name=profile]').forEach(r => r.addEventListener('change', updateProfile));

function printSettings(f) {
  const p = f.profile.value;
  if (p === 'custom') {
    return { infill: f.infill.value ? Number(f.infill.value) : null,
             layer_height: f.layer.value ? Number(f.layer.value) : null };
  }
  if (PROFILES[p]) return { infill: PROFILES[p].infill, layer_height: PROFILES[p].layer };
  return { infill: null, layer_height: null };   // "Let Nico choose"
}

// The deadline can't be in the past.
orderForm.neededBy.min = new Date().toISOString().slice(0, 10);

function chosenFilaments() {
  return [...orderForm.querySelectorAll('input[name=filament]:checked')].map(r => r.value);
}
function chosenFilament() { return chosenFilaments()[0] || null; }

orderForm.querySelectorAll('input[name=colorMode]').forEach(r => r.addEventListener('change', renderFilaments));

// Live 3D preview + model size as soon as a file is picked.
const filePreview = document.getElementById('file-preview');
const fileSize = document.getElementById('file-size');
orderForm.file.addEventListener('change', async () => {
  const file = orderForm.file.files[0];
  filePreview.hidden = true;
  fileSize.hidden = true;
  if (!file || !/\.(3mf|stl)$/i.test(file.name) || file.size > MAX_FILE) return;
  filePreview.hidden = false;
  filePreview.textContent = t('loading3d');
  try {
    const s = await window.Viewer.show(filePreview, await file.arrayBuffer(), file.name);
    fileSize.textContent = t('modelSize') + ': ' + fmtDims(s);
    fileSize.hidden = false;
  } catch (e) {
    filePreview.textContent = t('previewFailed');
  }
});

let allFilaments = [];   // also out-of-stock ones, to name them on old orders

async function loadFilaments() {
  const { data, error } = await sb.from('filaments')
    .select('id, name, material, color, color_hex, grams_left, available')
    .order('material').order('color');
  allFilaments = error ? [] : data;
  filaments = allFilaments.filter(f => f.available && f.grams_left > 0);
  window.AIHelper.setFilaments(filaments);
  renderFilaments();
  renderOrders();   // multi-colour orders need the filament list for their names
}

// Filaments shown as clickable spool cards instead of a dropdown.
function isMulti() { return orderForm.colorMode.value === 'multi'; }

function renderFilaments() {
  const keep = chosenFilaments();
  const multi = isMulti();
  filGrid.replaceChildren();
  document.getElementById('multi-hint').hidden = !multi;
  document.getElementById('color-notes-box').hidden = !multi;
  if (!filaments.length) { filGrid.append(el('p', { class: 'muted', text: t('noFilaments') })); return; }
  filaments.forEach((f, i) => {
    // Radio buttons for one colour, checkboxes for several.
    const radio = el('input', { type: multi ? 'checkbox' : 'radio', name: 'filament', value: f.id });
    radio.checked = keep.length ? keep.includes(f.id) && (multi || f.id === keep[0]) : (!multi && i === 0);
    filGrid.append(el('label', { class: 'fil-card' },
      radio,
      spool(f.color_hex),
      el('span', { class: 'fil-text' },
        el('strong', { text: f.color }),
        el('span', { class: 'muted', text: f.material + ' · ' + f.name }))));
  });
}

async function loadOrders() {
  const { data, error } = await sb.from('orders')
    .select('*, filaments(name, material, color, color_hex)')
    // Only your own orders (admins can read everyone's, so filter explicitly).
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  orders = error ? [] : data;
  renderOrders();
}

function renderOrders() {
  ordersBox.replaceChildren();
  if (!orders.length) { ordersBox.append(el('p', { class: 'muted', text: t('noOrders') })); return; }
  for (const o of orders) {
    let what;
    if (o.source_type === 'makerworld') what = el('a', { href: safeUrl(o.makerworld_url), target: '_blank', rel: 'noopener', text: t('link') });
    else if (o.source_type === 'file') what = el('span', { text: t('file') + ': ' + (o.file_path || '').split('/').pop().replace(/^\d+-/, '') });
    else what = el('span', { text: o.description });

    const opts = [settingsText(o), '× ' + o.quantity].join(' · ');

    const card = el('div', { class: 'order' },
      el('div', { class: 'order-head' }, statusBadge(o.status), el('span', { class: 'muted', text: fmtDate(o.created_at) })),
      progress(o.status),
      el('div', {}, what),
      el('div', { class: 'muted with-spool' }, ...filamentsLine(o, allFilaments)),
      o.color_notes ? el('div', { class: 'desc', text: t('colorsLabel') + ': ' + o.color_notes }) : null,
      el('div', { class: 'muted', text: opts }),
      el('div', { class: 'muted', text: orderDetails(o) }),
      o.source_type === 'file' ? previewButton(o.file_path) : null,
      photoView(o.photo_path),
      o.notes ? el('div', { class: 'muted', text: o.notes }) : null,
      o.price !== null ? el('div', {}, el('strong', { text: t('price') + ': ' + fmtPrice(o.price) }), o.paid ? ' ✓ ' + t('paid') : '') : null,
      o.admin_note ? el('div', { class: 'note', text: t('message') + ': ' + o.admin_note }) : null,
      o.status === 'quoted' ? quoteBox(o) : null,
      o.status === 'countered'
        ? el('div', { class: 'quote', text: t('waitingCounter').replace('{p}', fmtPrice(o.counter_price)) }) : null,
      o.price !== null && !o.paid && !['new', 'quoted', 'countered', 'cancelled'].includes(o.status)
        ? el('div', { class: 'pay', text: t('toPay') + ': ' + fmtPrice(o.price) + '. ' + cfg.PAYMENT_INFO[lang] }) : null
    );
    ordersBox.append(card);
  }
}

// Accept / decline buttons for an order that has a price and waits for an answer.
function quoteBox(o) {
  const msg = el('span', { class: 'msg' });
  const answer = async accept => {
    if (!accept && !confirm(t('confirmDecline'))) return;
    box.querySelectorAll('button').forEach(b => { b.disabled = true; });
    const { error } = await sb.rpc('respond_to_quote', { order_id: o.id, accept });
    if (error) {
      box.querySelectorAll('button').forEach(b => { b.disabled = false; });
      return showMsg(msg, error.message, 'err');
    }
    loadOrders();
  };
  // Suggest a price within 2 EUR of the quote (the database checks this too).
  const min = Math.max(0, Number(o.price) - 2);
  const max = Number(o.price) + 2;
  const amount = el('input', { type: 'number', min: min.toFixed(2), max: max.toFixed(2), step: '0.5', value: Number(o.price).toFixed(2) });
  const suggest = async () => {
    const v = Math.round(Number(amount.value) * 100) / 100;
    if (!(v >= min && v <= max) || v === Number(o.price)) {
      return showMsg(msg, t('suggestRange') + ' ' + fmtPrice(min) + ' – ' + fmtPrice(max), 'err');
    }
    box.querySelectorAll('button').forEach(b => { b.disabled = true; });
    const { error } = await sb.rpc('counter_quote', { order_id: o.id, amount: v });
    if (error) {
      box.querySelectorAll('button').forEach(b => { b.disabled = false; });
      return showMsg(msg, error.message, 'err');
    }
    loadOrders();
  };

  const box = el('div', { class: 'quote' },
    el('div', {}, el('strong', { text: t('quoteQuestion') }), ' ', cfg.PAYMENT_INFO[lang]),
    el('div', { class: 'actions' },
      el('button', { type: 'button', class: 'primary', text: t('accept'), onclick: () => answer(true) }),
      el('button', { type: 'button', class: 'ghost', text: t('decline'), onclick: () => answer(false) })),
    el('div', { class: 'counter' },
      el('span', { class: 'muted', text: t('orSuggest') + ' (' + fmtPrice(min) + ' – ' + fmtPrice(max) + ')' }),
      el('div', { class: 'actions' }, amount,
        el('button', { type: 'button', class: 'ghost', text: t('suggest'), onclick: suggest }))),
    msg);
  return box;
}

// Only allow http(s) links, so a "javascript:" link can never be stored and clicked.
function safeUrl(u) {
  return /^https?:\/\//i.test(u || '') ? u : '#';
}

orderForm.addEventListener('submit', async e => {
  e.preventDefault();
  const f = orderForm;
  const source = f.source.value;
  const row = {
    source_type: source,
    filament_id: chosenFilament(),
    ...printSettings(f),
    quantity: Number(f.quantity.value) || 1,
    notes: f.notes.value.trim() || null,
    use_place: f.usePlace.value || null,
    strength: f.strength.value || null,
    needed_by: f.neededBy.value || null
  };

  if (!row.filament_id) return showMsg(orderMsg, t('errFilament'), 'err');

  if (isMulti()) {
    const ids = chosenFilaments();
    const notes = f.colorNotes.value.trim();
    if (ids.length < 2) return showMsg(orderMsg, t('errMulti'), 'err');
    if (notes.length < 5) { f.colorNotes.focus(); return showMsg(orderMsg, t('errColorNotes'), 'err'); }
    row.filament_ids = ids;
    row.color_notes = notes;
  }

  if (f.sizeMode.value === 'custom') {
    const cm = v => (v.value === '' ? null : Number(v.value));
    row.width_cm = cm(f.width);
    row.depth_cm = cm(f.depth);
    row.height_cm = cm(f.height);
    const set = [row.width_cm, row.depth_cm, row.height_cm].filter(v => v !== null);
    if (!set.length || set.some(v => !(v >= 0.5 && v <= 100))) return showMsg(orderMsg, t('errSize'), 'err');
  }

  let file = null;
  if (source === 'makerworld') {
    const url = f.url.value.trim();
    if (!/^https:\/\/(www\.)?makerworld\.com\//i.test(url)) return showMsg(orderMsg, t('errUrl'), 'err');
    row.makerworld_url = url;
  } else if (source === 'file') {
    file = f.file.files[0];
    if (!file || !/\.(3mf|stl)$/i.test(file.name) || file.size > MAX_FILE) return showMsg(orderMsg, t('errFile'), 'err');
  } else {
    const d = f.description.value.trim();
    if (!d) return showMsg(orderMsg, t('errDesc'), 'err');
    row.description = d;
  }

  const btn = f.querySelector('button[type=submit]');
  btn.disabled = true;
  showMsg(orderMsg, t('sending'));

  if (file) {
    // Files go in a folder named after the user id; the storage rules require this.
    const path = `${user.id}/${Date.now()}-${file.name.replace(/[^\w.\-]/g, '_')}`;
    const up = await sb.storage.from('models').upload(path, file, { contentType: 'application/octet-stream' });
    if (up.error) { btn.disabled = false; return showMsg(orderMsg, up.error.message, 'err'); }
    row.file_path = path;
  }

  const { error } = await sb.from('orders').insert(row);
  btn.disabled = false;
  if (error) return showMsg(orderMsg, error.message, 'err');

  showMsg(orderMsg, t('sent'), 'ok');
  f.reset();
  f.querySelectorAll('[data-src]').forEach(n => { n.hidden = n.dataset.src !== 'makerworld'; });
  updateSizeMode();
  updateProfile();
  filePreview.hidden = true;
  fileSize.hidden = true;
  renderFilaments();
  loadOrders();
});

window.onLangChange = () => { renderFilaments(); renderOrders(); window.Admin.rerender(); };

const adminBanner = document.getElementById('admin-banner');

async function showShop() {
  appBox.hidden = false;
  await Promise.all([loadFilaments(), loadOrders()]);
}

// Admins can switch to the customer view to test ordering, then switch back.
document.getElementById('as-customer').addEventListener('click', async () => {
  window.Admin.stop();
  adminBanner.hidden = false;
  window.scrollTo(0, 0);
  await showShop();
});
document.getElementById('back-admin').addEventListener('click', async () => {
  appBox.hidden = true;
  adminBanner.hidden = true;
  window.scrollTo(0, 0);
  await window.Admin.start();
});

// After login, admins get the admin view; everyone else gets the shop.
setupAuth({
  allowSignup: true,
  onIn: async u => {
    user = u;
    const { data, error } = await sb.from('profiles').select('is_admin').eq('id', u.id).maybeSingle();
    if (error) console.error('Admin check failed:', error.message);
    if (data && data.is_admin) {
      await window.Admin.start();
    } else {
      await showShop();
    }
  },
  onOut: () => {
    user = null;
    appBox.hidden = true;
    adminBanner.hidden = true;
    orders = [];
    ordersBox.replaceChildren();
    window.Admin.stop();
  }
});
