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
    recommended: 'Que elija Nico', yourChoice: 'Eliges tú', notes: 'Notas',
    size: 'Tamaño', sizeOriginal: 'Tamaño original (como está diseñado)', sizeCustom: 'Tamaño personalizado',
    width: 'Ancho (cm)', depth: 'Fondo (cm)', height: 'Alto (cm)',
    sizeHint: 'Rellena al menos uno. Deja los demás vacíos para mantener las proporciones.',
    errSize: 'Pon al menos una medida entre 0,5 y 100 cm.',
    usePlace: '¿Dónde se va a usar?', strength: '¿Qué resistencia necesita?', neededBy: 'Lo necesito para (opcional)',
    notSure: 'No lo sé', use_indoor: 'Dentro de casa', use_outdoor: 'Exterior (sol, lluvia)', use_car: 'En el coche',
    use_kitchen: 'Cocina', use_bathroom: 'Baño / con agua',
    str_decorative: 'Solo decoración', str_everyday: 'Uso diario', str_strong: 'Resistente / aguanta peso',
    sizeLabel: 'Tamaño', originalSize: 'tamaño original', useLabel: 'Uso', strengthLabel: 'Resistencia', neededLabel: 'Para el',
    soon: 'pronto', printStyle: 'Tipo de impresión', settings: 'Ajustes',
    colorMode: 'Colores', single: 'Un color', multi: 'Varios colores',
    multiHint: 'Elige 2 o más filamentos.', colorNotes: '¿Qué color va en cada parte? (obligatorio)',
    colorNotesPh: 'Ej.: el cuerpo en blanco, las letras de arriba en rojo, la base en negro',
    errMulti: 'Elige al menos 2 filamentos para una impresión de varios colores.',
    errColorNotes: 'Escribe qué color va en cada parte.', colorsLabel: 'Colores',
    preview3d: 'Ver en 3D', loading3d: 'Cargando vista 3D…', modelSize: 'Tamaño del modelo',
    previewFailed: 'No hay vista previa de este archivo (se puede imprimir igual).',
    photo: 'Foto', photoCaption: 'Tu impresión terminada', uploadPhoto: 'Subir foto',
    photoDone: 'Foto subida.', calc: 'Calculadora de precio', gramsFor: 'Gramos',
    hours: 'Tiempo de impresión (horas)', suggested: 'Precio sugerido', usePrice: 'Usar este precio',
    stockPending: 'El filamento se resta del stock al guardar como Listo o Entregado.',
    stockDone: '✓ Filamento restado del stock.', stockNoGrams: 'Pon los gramos para actualizar el stock automáticamente.',
    prof_auto: 'Que elija Nico', profd_auto: 'Lo mejor si no estás seguro',
    prof_balanced: 'Equilibrado', profd_balanced: 'Va bien para casi todo',
    prof_fast: 'Rápido', profd_fast: 'Listo antes, acabado más basto',
    prof_quality: 'Máximo detalle', profd_quality: 'Más liso y preciso, tarda más',
    prof_strong: 'Extra resistente', profd_strong: 'Para piezas que aguantan peso o uso duro',
    prof_saver: 'Económico', profd_saver: 'Gasta menos filamento, más barato',
    prof_custom: 'Elegir exacto', profd_custom: 'Elige tú el relleno y la altura de capa',
    aiSearch: 'Buscar en MakerWorld', aiSearched: 'Buscando "{w}" en MakerWorld en una pestaña nueva. Copia el enlace del modelo que te guste en el pedido.',
    clearTest: 'Borrar mis pedidos de prueba', clearNone: 'No tienes pedidos de prueba.',
    clearConfirm: '¿Borrar tus {n} pedido(s) de prueba y sus archivos? Los pedidos de la familia no se tocan.',
    clearDone: '{n} pedido(s) de prueba borrados.',
    notesPh: 'Dirección de envío, fecha límite, detalles…', send: 'Enviar pedido',
    sending: 'Enviando…', sent: '¡Pedido enviado!', myOrders: 'Mis pedidos', noOrders: 'Aún no hay pedidos.',
    errUrl: 'Pon un enlace que empiece por https://makerworld.com/',
    errFile: 'Elige un archivo .3mf o .stl de 50 MB como máximo.',
    errDesc: 'Escribe una descripción.', errFilament: 'Elige un filamento.',
    noFilaments: 'No hay filamentos disponibles ahora mismo.',
    price: 'Precio', paid: 'Pagado', message: 'Mensaje', file: 'Archivo', link: 'Enlace',
    status_new: 'Nuevo', status_quoted: 'Presupuestado', status_accepted: 'Aceptado', status_paid: 'Pagado',
    status_printing: 'Imprimiendo', status_done: 'Listo', status_shipped: 'Entregado',
    status_cancelled: 'Cancelado',
    aiTitle: '¿No sabes qué elegir? Pregunta al asistente IA',
    aiIntro: 'Te ayuda a elegir filamento y ajustes, y escribe una descripción detallada para tu pedido. Funciona en tu dispositivo; no se envía nada a ningún servidor.',
    aiStart: 'Iniciar asistente', aiDownload: 'La primera vez descarga unos cientos de MB (mejor con Wi-Fi). Después se queda guardado.',
    aiLoading: 'Cargando el asistente…', aiNoGpu: 'Tu navegador no puede ejecutar el asistente. Prueba con Chrome o Edge actualizado, mejor en un ordenador.',
    aiFailed: 'El asistente no ha podido funcionar en este dispositivo.', aiPh: 'Ej.: quiero un soporte para el móvil para el coche',
    aiSend: 'Enviar', aiUse: 'Usar en mi pedido', aiChatFirst: 'Primero cuéntale al asistente lo que quieres.',
    aiWriting: 'Escribiendo la descripción…', aiUsed: 'Descripción añadida al pedido. Revísala antes de enviar.',
    aiHello: '¡Hola! ¿Qué te gustaría imprimir? Cuéntame para qué es y más o menos qué tamaño tiene.',
    aiSummaryPrompt: 'Escribe ahora la petición final para Nico basada en nuestra conversación: qué es el objeto, tamaño, para qué se usa, filamento recomendado de la lista, relleno y altura de capa. Texto simple, máximo 80 palabras, sin saludo.',
    quoteQuestion: '¿Aceptas este precio?', accept: 'Aceptar', decline: 'Rechazar',
    status_countered: 'Contraoferta', orSuggest: 'O propón otro precio', suggest: 'Proponer precio',
    suggestRange: 'Elige un precio distinto entre', waitingCounter: 'Propusiste {p}. Esperando respuesta.',
    counterOffer: 'Contraoferta del cliente', acceptCounter: 'Aceptar contraoferta',
    confirmDecline: '¿Rechazar este precio? El pedido se cancelará.', toPay: 'A pagar en persona',
    statAccepted: 'Por imprimir', statUnpaid: 'Sin cobrar', statEarned: 'Ganado en total',
    viewAsCustomer: 'Ver como cliente', viewingAsCustomer: 'Estás viendo la tienda como cliente. Tus pedidos de prueba aparecen en el panel de admin.',
    backToAdmin: 'Volver al admin',
    tabTest: 'Probar registro',
    testIntro: 'Crea una cuenta de prueba con una versión "+" de tu Gmail (por ejemplo nombre+test123456@gmail.com). Gmail la entrega en tu bandeja normal, pero Supabase la trata como otra persona, así que recibes el mismo correo de confirmación que tu familia.',
    testPassword: 'Contraseña de la cuenta de prueba (mín. 6)', testCreate: 'Crear cuenta de prueba',
    testSent: 'Cuenta de prueba {e} creada. Mira tu Gmail (también spam) y abre el enlace en el móvil. En este portátil entrarías como la cuenta de prueba.',
    testNoEmail: 'La cuenta se creó sin correo, porque la confirmación por email está desactivada en Supabase.',
    testLimit: 'El servicio de correo gratuito de Supabase solo envía 2 correos por hora para toda la web. Cada prueba gasta uno, así que probar puede retrasar los correos de tu familia.',
    testAccounts: 'Tus cuentas de prueba', testNone: 'No hay cuentas de prueba.', testDelete: 'Borrar cuentas de prueba',
    testDeleteConfirm: '¿Borrar {n} cuenta(s) de prueba con sus pedidos y archivos? Las cuentas reales no se tocan.',
    testDeleted: '{n} cuenta(s) de prueba borradas.',
    deleteOrder: 'Borrar pedido', notDeleted: 'El pedido no se ha borrado.',
    confirmDeleteOrder: '¿Borrar para siempre este pedido de {n}? Tampoco lo verá ya. Para solo ocultarlo, pon el estado en Cancelado.',
    errRateLimit: 'Demasiados correos: Supabase solo envía 2 por hora. Inténtalo de nuevo dentro de una hora.',
    errNotAuthorized: 'Supabase no ha querido enviar correo a esta dirección. Su servicio gratuito puede que solo envíe a miembros de tu equipo de Supabase.',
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
    recommended: 'Let Nico choose', yourChoice: 'Your choice', notes: 'Notes',
    size: 'Size', sizeOriginal: 'Original size (as designed)', sizeCustom: 'Custom size',
    width: 'Width (cm)', depth: 'Depth (cm)', height: 'Height (cm)',
    sizeHint: 'Fill in at least one. Leave the others empty to keep the proportions.',
    errSize: 'Enter at least one size between 0.5 and 100 cm.',
    usePlace: 'Where will it be used?', strength: 'How strong must it be?', neededBy: 'Needed by (optional)',
    notSure: 'Not sure', use_indoor: 'Indoors', use_outdoor: 'Outdoors (sun, rain)', use_car: 'In a car',
    use_kitchen: 'Kitchen', use_bathroom: 'Bathroom / wet',
    str_decorative: 'Decoration only', str_everyday: 'Everyday use', str_strong: 'Strong / holds weight',
    sizeLabel: 'Size', originalSize: 'original size', useLabel: 'Use', strengthLabel: 'Strength', neededLabel: 'Needed by',
    soon: 'soon', printStyle: 'Print style', settings: 'Settings',
    colorMode: 'Colours', single: 'Single colour', multi: 'Multi-colour',
    multiHint: 'Pick 2 or more filaments.', colorNotes: 'Which colour goes where? (required)',
    colorNotesPh: 'E.g. body in white, the letters on top in red, the base in black',
    errMulti: 'Pick at least 2 filaments for a multi-colour print.',
    errColorNotes: 'Write which colour goes where.', colorsLabel: 'Colours',
    preview3d: 'Preview in 3D', loading3d: 'Loading 3D preview…', modelSize: 'Model size',
    previewFailed: 'No preview for this file (it can still be printed).',
    photo: 'Photo', photoCaption: 'Your finished print', uploadPhoto: 'Upload photo',
    photoDone: 'Photo uploaded.', calc: 'Price calculator', gramsFor: 'Grams',
    hours: 'Print time (hours)', suggested: 'Suggested price', usePrice: 'Use this price',
    stockPending: 'Filament is subtracted from stock when you save as Ready or Delivered.',
    stockDone: '✓ Filament subtracted from stock.', stockNoGrams: 'Enter the grams to update the stock automatically.',
    prof_auto: 'Let Nico choose', profd_auto: 'Best if you are not sure',
    prof_balanced: 'Good all-rounder', profd_balanced: 'Works well for most things',
    prof_fast: 'Quick print', profd_fast: 'Ready sooner, rougher surface',
    prof_quality: 'Fine detail', profd_quality: 'Smoother and sharper, takes longer',
    prof_strong: 'Extra strong', profd_strong: 'For parts that hold weight or get used hard',
    prof_saver: 'Budget', profd_saver: 'Uses less filament, cheaper',
    prof_custom: 'Choose exactly', profd_custom: 'Pick infill and layer height yourself',
    aiSearch: 'Search MakerWorld', aiSearched: 'Searching MakerWorld for "{w}" in a new tab. Copy the link of a model you like into the order.',
    clearTest: 'Clear my test orders', clearNone: 'You have no test orders.',
    clearConfirm: 'Delete your {n} test order(s) and their files? Family orders are not touched.',
    clearDone: '{n} test order(s) deleted.',
    notesPh: 'Delivery address, deadline, details…', send: 'Send order',
    sending: 'Sending…', sent: 'Order sent!', myOrders: 'My orders', noOrders: 'No orders yet.',
    errUrl: 'Enter a link starting with https://makerworld.com/',
    errFile: 'Choose a .3mf or .stl file of 50 MB or less.',
    errDesc: 'Write a description.', errFilament: 'Choose a filament.',
    noFilaments: 'No filaments available right now.',
    price: 'Price', paid: 'Paid', message: 'Message', file: 'File', link: 'Link',
    status_new: 'New', status_quoted: 'Quoted', status_accepted: 'Accepted', status_paid: 'Paid',
    status_printing: 'Printing', status_done: 'Ready', status_shipped: 'Delivered',
    status_cancelled: 'Cancelled',
    aiTitle: 'Not sure what to choose? Ask the AI helper',
    aiIntro: 'It helps you pick a filament and settings, and writes a detailed description for your order. It runs on your device; nothing is sent to a server.',
    aiStart: 'Start helper', aiDownload: 'The first time it downloads a few hundred MB (use Wi-Fi). After that it stays saved.',
    aiLoading: 'Loading the helper…', aiNoGpu: 'Your browser cannot run the helper. Try an up-to-date Chrome or Edge, ideally on a computer.',
    aiFailed: 'The helper could not run on this device.', aiPh: 'E.g. I want a phone holder for the car',
    aiSend: 'Send', aiUse: 'Use in my order', aiChatFirst: 'First tell the helper what you want.',
    aiWriting: 'Writing the description…', aiUsed: 'Description added to the order. Check it before sending.',
    aiHello: 'Hi! What would you like printed? Tell me what it is for and roughly how big it is.',
    aiSummaryPrompt: 'Now write the final request for Nico based on our conversation: what the object is, size, what it is used for, recommended filament from the list, infill and layer height. Plain text, max 80 words, no greeting.',
    quoteQuestion: 'Do you accept this price?', accept: 'Accept', decline: 'Decline',
    status_countered: 'Counter offer', orSuggest: 'Or suggest another price', suggest: 'Suggest price',
    suggestRange: 'Choose a different price between', waitingCounter: 'You suggested {p}. Waiting for an answer.',
    counterOffer: 'Customer suggests', acceptCounter: 'Accept counter offer',
    confirmDecline: 'Decline this price? The order will be cancelled.', toPay: 'To pay in person',
    statAccepted: 'To print', statUnpaid: 'Unpaid', statEarned: 'Lifetime earned',
    viewAsCustomer: 'View as customer', viewingAsCustomer: 'You are viewing the shop as a customer. Your test orders show up in the admin panel.',
    backToAdmin: 'Back to admin',
    tabTest: 'Test sign-up',
    testIntro: 'Creates a test account at a "+" version of your Gmail address (for example name+test123456@gmail.com). Gmail delivers it to your normal inbox, but Supabase treats it as a new person, so you get the same confirmation email as your family.',
    testPassword: 'Password for the test account (min. 6)', testCreate: 'Create test account',
    testSent: 'Test account {e} created. Check your Gmail (also spam) and open the link on your phone. On this laptop it would log you in as the test account.',
    testNoEmail: 'The account was created without an email, because email confirmation is turned off in Supabase.',
    testLimit: 'Supabase\'s free email service sends only 2 emails per hour for the whole site. Each test uses one, so testing can delay your family\'s emails.',
    testAccounts: 'Your test accounts', testNone: 'No test accounts.', testDelete: 'Delete test accounts',
    testDeleteConfirm: 'Delete {n} test account(s) with their orders and files? Real accounts are not touched.',
    testDeleted: '{n} test account(s) deleted.',
    deleteOrder: 'Delete order', notDeleted: 'The order was not deleted.',
    confirmDeleteOrder: 'Delete this order from {n} for good? They will not see it any more either. To only hide it, set the status to Cancelled instead.',
    errRateLimit: 'Too many emails: Supabase sends only 2 per hour. Please try again in an hour.',
    errNotAuthorized: 'Supabase refused to email this address. Its free email service may only send to members of your Supabase team.',
    adminTitle: 'Admin panel', noAccess: 'This account is not an admin.',
    orders: 'Orders', filaments: 'Filaments', all: 'All', save: 'Save', saved: 'Saved',
    download: 'Download', customer: 'Customer', adminNote: 'Message to customer', delete: 'Delete',
    addFilament: 'Add filament', fName: 'Brand', fMaterial: 'Material', fColor: 'Colour',
    fGrams: 'Grams left', fLow: 'Low warning (g)', fAvailable: 'Available', low: 'LOW',
    add: 'Add', confirmDelete: 'Delete this filament?'
  }
};

// "paid" is tracked with the separate Paid tick box, not as a status.
const STATUSES = ['new', 'quoted', 'countered', 'accepted', 'printing', 'done', 'shipped', 'cancelled'];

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

// Print style presets -> layer height (mm) and infill (%), saved in the order.
const PROFILES = {
  balanced: { layer: 0.20, infill: 15 },
  fast:     { layer: 0.28, infill: 10 },
  quality:  { layer: 0.12, infill: 15 },
  strong:   { layer: 0.20, infill: 40 },
  saver:    { layer: 0.24, infill: 8 }
};

// "Good all-rounder (0.20 mm · 15%)", or just the numbers for custom settings.
function settingsText(o, nobody) {
  if (o.infill === null && o.layer_height === null) return t(nobody || 'recommended');
  const nums = [o.layer_height !== null ? Number(o.layer_height).toFixed(2) + ' mm' : null,
    o.infill !== null ? o.infill + '%' : null].filter(Boolean).join(' · ');
  const key = Object.keys(PROFILES).find(k =>
    PROFILES[k].layer === Number(o.layer_height) && PROFILES[k].infill === o.infill);
  return key ? t('prof_' + key) + ' (' + nums + ')' : nums;
}

// One line with size, use, strength and deadline (only the parts that are set).
function orderDetails(o) {
  const dims = [o.width_cm, o.depth_cm, o.height_cm];
  const size = dims.some(v => v !== null && v !== undefined)
    ? dims.map(v => (v === null || v === undefined ? '?' : Number(v))).join(' × ') + ' cm'
    : t('originalSize');
  const parts = [t('sizeLabel') + ': ' + size];
  if (o.use_place) parts.push(t('useLabel') + ': ' + t('use_' + o.use_place));
  if (o.strength) parts.push(t('strengthLabel') + ': ' + t('str_' + o.strength));
  if (o.needed_by) {
    const d = new Date(o.needed_by + 'T00:00:00');
    const days = Math.ceil((d - new Date()) / 86400000);
    parts.push(t('neededLabel') + ': ' + d.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-GB', { dateStyle: 'medium' })
      + (days <= 7 && !['shipped', 'cancelled'].includes(o.status) ? ' ⚠ ' + t('soon') : ''));
  }
  return parts.join(' · ');
}

// All filaments of an order (multi-colour orders have several).
function orderFilaments(o, all) {
  const ids = o.filament_ids && o.filament_ids.length ? o.filament_ids : [o.filament_id].filter(Boolean);
  return ids.map(id => all.find(f => f.id === id) || (o.filaments && o.filament_id === id ? { id, ...o.filaments } : null))
    .filter(Boolean);
}

// Spools + names, e.g. "PLA Red (Bambu Lab) + PLA White (Sunlu)".
function filamentsLine(o, all) {
  const list = orderFilaments(o, all);
  if (!list.length) return [el('span', { text: '—' })];
  return [...list.map(f => spool(f.color_hex, true)), el('span', { text: list.map(filamentLabel).join(' + ') })];
}

function fmtDims(s) {
  return [s.w, s.d, s.h].map(v => Math.round(v)).join(' × ') + ' mm';
}

// Button that loads a 3D preview of a stored STL/3MF file only when clicked.
function previewButton(path) {
  if (!/\.(stl|3mf)$/i.test(path || '')) return null;
  const box = el('div', { class: 'preview' });
  box.hidden = true;
  const btn = el('button', { type: 'button', class: 'ghost', text: '🧊 ' + t('preview3d'), onclick: async () => {
    btn.disabled = true;
    box.hidden = false;
    box.textContent = t('loading3d');
    try {
      const { data, error } = await sb.storage.from('models').createSignedUrl(path, 600);
      if (error) throw error;
      const buf = await (await fetch(data.signedUrl)).arrayBuffer();
      const s = await window.Viewer.show(box, buf, path);
      box.after(el('div', { class: 'muted', text: t('modelSize') + ': ' + fmtDims(s) }));
      btn.remove();
    } catch (e) {
      box.textContent = t('previewFailed');
      btn.disabled = false;
    }
  } });
  return el('div', { class: 'preview-wrap' }, btn, box);
}

// Photo of the finished print, loaded through a temporary signed link.
function photoView(path) {
  if (!path) return null;
  const img = el('img', { class: 'photo', alt: t('photo') });
  sb.storage.from('models').createSignedUrl(path, 3600).then(({ data }) => { if (data) img.src = data.signedUrl; });
  return el('figure', { class: 'photo-wrap' }, img, el('figcaption', { class: 'muted', text: t('photoCaption') }));
}

// Plain-language text for the two email errors family members can hit.
function authErrorText(e) {
  const m = (e && (e.code || '') + ' ' + (e.message || '')) || '';
  if (/rate.?limit/i.test(m)) return t('errRateLimit');
  if (/not.?authorized/i.test(m)) return t('errNotAuthorized');
  return e.message;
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
const STEPS = ['new', 'quoted', 'accepted', 'printing', 'done', 'shipped'];
function progress(status) {
  if (status === 'cancelled') return null;
  const at = STEPS.indexOf(status === 'countered' ? 'quoted' : status);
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
    if (res.error) showMsg(msg, authErrorText(res.error), 'err');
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
