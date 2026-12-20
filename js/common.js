// Shared code for the customer page and the admin page.
const cfg = window.APP_CONFIG;
const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY);

const STR = {
  es: {
    title: 'Impresiones 3D', logout: 'Salir', login: 'Entrar', signup: 'Crear cuenta',
    name: 'Nombre', email: 'Correo', password: 'Contraseña (mín. 6)',
    checkEmail: 'Revisa tu correo y pulsa el enlace para activar la cuenta.',
    heroTitle: 'Pide tu impresión 3D', heroText: 'Envía un enlace, un archivo o una idea, elige el color y yo lo imprimo.',
    statOpen: 'Pedidos abiertos', statQuote: 'Por presupuestar', statPrinting: 'Imprimiendo', statLow: 'Filamentos bajos',
    forgot: '¿Olvidaste la contraseña?', enterEmail: 'Escribe tu correo arriba primero.',
    resetSent: 'Te hemos enviado un correo con un enlace para cambiar la contraseña.',
    newPassword: 'Nueva contraseña (mín. 6)', passwordChanged: 'Contraseña cambiada.',
    newOrder: 'Nuevo pedido', whatToPrint: '¿Qué quieres imprimir?',
    srcMakerworld: 'Enlace de MakerWorld', srcFile: 'Archivo 3MF / STL', srcDescription: 'Describirlo',
    mwLink: 'Enlace de MakerWorld', fileLabel: 'Archivo (.3mf o .stl, máx. 50 MB)',
    descLabel: 'Describe lo que quieres (tamaño, forma, para qué es…)',
    filament: 'Filamento', infill: 'Relleno', layer: 'Altura de capa', quantity: 'Cantidad',
    recommended: 'Recomendado', notes: 'Notas',
    notesPh: 'Dirección de envío, fecha límite, detalles…', send: 'Enviar pedido',
    sending: 'Enviando…', sent: '¡Pedido enviado!', myOrders: 'Mis pedidos', noOrders: 'Aún no hay pedidos.',
    errUrl: 'Pon un enlace que empiece por https://makerworld.com/',
    errFile: 'Elige un archivo .3mf o .stl de 50 MB como máximo.',
    errDesc: 'Escribe una descripción.', errFilament: 'Elige un filamento.',
    noFilaments: 'No hay filamentos disponibles ahora mismo.',
    price: 'Precio', paid: 'Pagado', message: 'Mensaje', file: 'Archivo', link: 'Enlace',
    status_new: 'Nuevo', status_quoted: 'Presupuestado', status_paid: 'Pagado',
    status_printing: 'Imprimiendo', status_done: 'Terminado', status_shipped: 'Enviado',
    status_cancelled: 'Cancelado',
    // admin
    adminTitle: 'Panel de admin', noAccess: 'Esta cuenta no es de administrador.',
    orders: 'Pedidos', filaments: 'Filamentos', all: 'Todos', save: 'Guardar', saved: 'Guardado',
    download: 'Descargar', customer: 'Cliente', adminNote: 'Mensaje al cliente', delete: 'Borrar',
    addFilament: 'Añadir filamento', fName: 'Marca', fMaterial: 'Material', fColor: 'Color',
    fGrams: 'Gramos restantes', fLow: 'Aviso bajo (g)', fAvailable: 'Disponible', low: 'BAJO',
    add: 'Añadir', confirmDelete: '¿Borrar este filamento?'
  },
  en: {
    title: '3D Prints', logout: 'Log out', login: 'Log in', signup: 'Sign up',
    name: 'Name', email: 'Email', password: 'Password (min. 6)',
    checkEmail: 'Check your email and click the link to activate your account.',
    heroTitle: 'Order your 3D print', heroText: 'Send a link, a file or an idea, pick a colour, and I print it.',
    statOpen: 'Open orders', statQuote: 'To quote', statPrinting: 'Printing', statLow: 'Low filaments',
    forgot: 'Forgot password?', enterEmail: 'Type your email above first.',
    resetSent: 'We sent you an email with a link to change your password.',
    newPassword: 'New password (min. 6)', passwordChanged: 'Password changed.',
    newOrder: 'New order', whatToPrint: 'What do you want printed?',
    srcMakerworld: 'MakerWorld link', srcFile: '3MF / STL file', srcDescription: 'Describe it',
    mwLink: 'MakerWorld link', fileLabel: 'File (.3mf or .stl, max 50 MB)',
    descLabel: 'Describe what you want (size, shape, what it is for…)',
    filament: 'Filament', infill: 'Infill', layer: 'Layer height', quantity: 'Quantity',
    recommended: 'Recommended', notes: 'Notes',
    notesPh: 'Delivery address, deadline, details…', send: 'Send order',
    sending: 'Sending…', sent: 'Order sent!', myOrders: 'My orders', noOrders: 'No orders yet.',
    errUrl: 'Enter a link starting with https://makerworld.com/',
    errFile: 'Choose a .3mf or .stl file of 50 MB or less.',
    errDesc: 'Write a description.', errFilament: 'Choose a filament.',
    noFilaments: 'No filaments available right now.',
    price: 'Price', paid: 'Paid', message: 'Message', file: 'File', link: 'Link',
    status_new: 'New', status_quoted: 'Quoted', status_paid: 'Paid',
    status_printing: 'Printing', status_done: 'Done', status_shipped: 'Shipped',
    status_cancelled: 'Cancelled',
    adminTitle: 'Admin panel', noAccess: 'This account is not an admin.',
    orders: 'Orders', filaments: 'Filaments', all: 'All', save: 'Save', saved: 'Saved',
    download: 'Download', customer: 'Customer', adminNote: 'Message to customer', delete: 'Delete',
    addFilament: 'Add filament', fName: 'Brand', fMaterial: 'Material', fColor: 'Colour',
    fGrams: 'Grams left', fLow: 'Low warning (g)', fAvailable: 'Available', low: 'LOW',
    add: 'Add', confirmDelete: 'Delete this filament?'
  }
};

const STATUSES = ['new', 'quoted', 'paid', 'printing', 'done', 'shipped', 'cancelled'];

let lang = localStorage.getItem('lang') || (navigator.language.startsWith('es') ? 'es' : 'en');

function t(key) {
  return (STR[lang] && STR[lang][key]) || STR.en[key] || key;
}

function applyStatic() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach(n => { n.placeholder = t(n.dataset.i18nPh); });
  document.querySelectorAll('.lang').forEach(b => b.classList.toggle('active', b.dataset.lang === lang));
}

function setLang(l) {
  lang = l;
  localStorage.setItem('lang', l);
  applyStatic();
  if (typeof window.onLangChange === 'function') window.onLangChange();
}

// Build DOM safely. Text is always set with textContent, so customer input
// can never inject HTML or scripts into the page.
function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else n.setAttribute(k, v);
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    n.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return n;
}

function showMsg(node, text, kind = 'info') {
  node.textContent = text || '';
  node.className = 'msg ' + kind;
}

function fmtDate(iso) {
  return new Date(iso).toLocaleString(lang === 'es' ? 'es-ES' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

function fmtPrice(p) {
  return p === null || p === undefined ? '—' : Number(p).toFixed(2) + ' ' + cfg.CURRENCY;
}

function filamentLabel(f) {
  if (!f) return '—';
  return `${f.material} ${f.color} (${f.name})`;
}

function statusBadge(s) {
  return el('span', { class: 'badge s-' + s, text: t('status_' + s) });
}

// A filament spool drawn in CSS, coloured with the filament's hex colour.
function spool(hex, small) {
  const s = el('span', { class: 'spool' + (small ? ' small' : '') });
  s.style.setProperty('--c', hex || '#888888');
  return s;
}

// Progress tracker: new -> quoted -> paid -> printing -> done -> shipped.
const STEPS = ['new', 'quoted', 'paid', 'printing', 'done', 'shipped'];
function progress(status) {
  if (status === 'cancelled') return null;
  const at = STEPS.indexOf(status);
  return el('ol', { class: 'steps' }, STEPS.map((s, i) =>
    el('li', { class: i < at ? 'done' : i === at ? 'now' : '' }, el('span', { text: t('status_' + s) }))));
}

// Login / signup box. onIn(user) runs once per sign-in, onOut() on sign-out.
function setupAuth({ allowSignup, onIn, onOut }) {
  const authBox = document.getElementById('auth');
  const form = document.getElementById('auth-form');
  const msg = document.getElementById('auth-msg');
  const submit = document.getElementById('auth-submit');
  const logout = document.getElementById('logout');
  let mode = 'login';
  let currentId = null;

  document.querySelectorAll('.lang').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

  // Light/dark switch, remembered in this browser.
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) themeBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
  });

  document.querySelectorAll('.tab[data-mode]').forEach(tab => {
    if (!allowSignup && tab.dataset.mode === 'signup') { tab.hidden = true; return; }
    tab.addEventListener('click', () => {
      mode = tab.dataset.mode;
      document.querySelectorAll('.tab[data-mode]').forEach(x => x.classList.toggle('active', x === tab));
      document.querySelectorAll('.signup-only').forEach(x => { x.hidden = mode !== 'signup'; });
      submit.dataset.i18n = mode;
      submit.textContent = t(mode);
      form.password.autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
      showMsg(msg, '');
    });
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    submit.disabled = true;
    showMsg(msg, '…');
    const email = form.email.value.trim();
    const password = form.password.value;
    let res;
    if (mode === 'signup') {
      res = await sb.auth.signUp({
        email, password,
        options: {
          data: { full_name: form.name.value.trim() },
          emailRedirectTo: location.origin + location.pathname
        }
      });
      if (!res.error && !res.data.session) showMsg(msg, t('checkEmail'), 'ok');
    } else {
      res = await sb.auth.signInWithPassword({ email, password });
    }
    if (res.error) showMsg(msg, res.error.message, 'err');
    else if (res.data.session) showMsg(msg, '');
    submit.disabled = false;
  });

  logout.addEventListener('click', () => sb.auth.signOut());

  // Forgot password: Supabase emails a link that logs the user in and
  // fires a PASSWORD_RECOVERY event, where we ask for the new password.
  const forgot = document.getElementById('forgot');
  const resetBox = document.getElementById('reset');
  if (forgot) forgot.addEventListener('click', async () => {
    const email = form.email.value.trim();
    if (!email) return showMsg(msg, t('enterEmail'), 'err');
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    showMsg(msg, error ? error.message : t('resetSent'), error ? 'err' : 'ok');
  });
  if (resetBox) {
    const resetForm = document.getElementById('reset-form');
    const resetMsg = document.getElementById('reset-msg');
    resetForm.addEventListener('submit', async e => {
      e.preventDefault();
      const { error } = await sb.auth.updateUser({ password: resetForm.password.value });
      if (error) return showMsg(resetMsg, error.message, 'err');
      resetForm.reset();
      showMsg(resetMsg, t('passwordChanged'), 'ok');
      setTimeout(() => { resetBox.hidden = true; showMsg(resetMsg, ''); }, 2000);
    });
  }

  // setTimeout: Supabase advises not to call other Supabase functions
  // directly inside this callback.
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY' && resetBox) resetBox.hidden = false;
    setTimeout(() => {
      const user = session && session.user;
      if (user) {
        authBox.hidden = true;
        logout.hidden = false;
        if (currentId !== user.id) { currentId = user.id; onIn(user); }
      } else {
        currentId = null;
        authBox.hidden = false;
        logout.hidden = true;
        onOut();
      }
    }, 0);
  });

  applyStatic();
}
