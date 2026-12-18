'use strict';

/* =========================================================
   Mis finanzas — los datos viven en este dispositivo (localStorage).
   Si conectas tu GitHub, se guarda además una copia en tu depósito privado.
   ========================================================= */

const KEY = 'misFinanzas.v1';
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
const HORMIGA = 20000; // un "gasto hormiga" es una compra de este valor o menos

const CATEGORIAS_BASE = [
  { id: 'mercado', nombre: 'Mercado', tipo: 'necesidad' },
  { id: 'comida', nombre: 'Comida afuera', tipo: 'gusto' },
  { id: 'domicilios', nombre: 'Domicilios', tipo: 'gusto' },
  { id: 'salidas', nombre: 'Salidas y rumba', tipo: 'gusto' },
  { id: 'transporte', nombre: 'Transporte', tipo: 'necesidad' },
  { id: 'servicios', nombre: 'Servicios y celular', tipo: 'necesidad' },
  { id: 'suscripciones', nombre: 'Suscripciones y apps', tipo: 'gusto' },
  { id: 'compras', nombre: 'Compras y ropa', tipo: 'gusto' },
  { id: 'salud', nombre: 'Salud y cuidado', tipo: 'necesidad' },
  { id: 'envios', nombre: 'Envíos a personas', tipo: 'gusto' },
  { id: 'efectivo', nombre: 'Efectivo', tipo: 'necesidad' },
  { id: 'otros', nombre: 'Otros', tipo: 'necesidad' },
];

// Plan por defecto: sueldo de 800.000, ahorro del 25 % (200.000) y el resto repartido en topes.
const PLAN = {
  ingresoMensual: 800000,
  metaAhorro: 25,
  topes: {
    servicios: 230000,   // celular 120.000 + internet 100.000 + recargas 10.000
    transporte: 40000,
    mercado: 20000,      // solo tu parte
    comida: 90000,       // comida afuera
    salidas: 50000,
    envios: 50000,       // vacas y cuentas con amigos
    domicilios: 10000,
    compras: 30000,
    suscripciones: 20000,
    salud: 20000,
    otros: 40000,        // imprevistos
  },
};

// Palabras para clasificar solo. Las de 4 letras o menos tienen que aparecer como palabra completa.
const PALABRAS = {
  domicilios: ['rappi', 'ifood', 'didi food', 'uber eats', 'domicilio', 'domicilios', 'merqueo'],
  suscripciones: ['netflix', 'spotify', 'disney', 'hbo', 'max com', 'prime video', 'amazon prime', 'primevideo', 'youtube', 'apple.com', 'icloud', 'google one', 'google play', 'crunchyroll', 'xbox', 'playstation', 'steam', 'chatgpt', 'openai', 'deezer', 'paramount', 'vix', 'canva', 'pagseguro', 'google', 'minecraft', 'tinder', 'gotinder', 'free fire', 'garena', 'roblox', 'diamantes', 'juego', 'juegos'],
  transporte: ['uber', 'didi', 'cabify', 'indriver', 'indrive', 'taxi', 'picap', 'transmilenio', 'tullave', 'sitp', 'terpel', 'primax', 'texaco', 'mobil', 'gasolina', 'peaje', 'parqueadero', 'biomax', 'esso', 'flypass', 'avianca', 'latam', 'wingo', 'terminal de transporte', 'bus', 'pasaje', 'pasajes', 'moto', 'mototaxi', 'buseta', 'transmetro', 'colectivo', 'ida', 'vuelta', 'regreso'],
  mercado: ['d1', 'ara', 'tiendas ara', 'jeronimo martins', 'exito', 'carulla', 'olimpica', 'jumbo', 'makro', 'alkosto', 'isimo', 'oxxo', 'supermercado', 'surtimax', 'super inter', 'mercado', 'fruver', 'carniceria', 'minimercado', 'autoservicio', 'sto', 'sao', 'urban fresh', 'urban fr', 'tienda'],
  comida: ['restaurante', 'rest', 'pizza', 'pizzeria', 'burger', 'hamburg', 'crepes', 'frisby', 'kfc', 'mcdonald', 'el corral', 'juan valdez', 'tostao', 'oma', 'starbucks', 'panaderia', 'cafe', 'sushi', 'asadero', 'pollo', 'subway', 'dominos', 'papa john', 'kokoriko', 'presto', 'wok', 'arepa', 'empanada', 'heladeria', 'helado', 'dunkin', 'qbano', 'jeno', 'piqueteadero', 'comidas', 'corrientazo', 'almuerzo', 'cafeteria', 'parrilla', 'salvator', 'salvators', 'fast food', 'tea', 'waffles', 'apparta', 'perro', 'perros', 'perro caliente', 'perros calientes', 'hamburguesa', 'salchipapa', 'comida', 'onces', 'mecato', 'desayuno', 'cena', 'jugo', 'gaseosa', 'tinto', 'pandebono', 'bunuelo', 'fresas', 'fresas con crema', 'postre', 'salpicon'],
  salidas: ['bar', 'gastrobar', 'discoteca', 'licorera', 'licores', 'cerveceria', 'cerveza', 'pub', 'club', 'cine', 'cinemark', 'cine colombia', 'procinal', 'tuboleta', 'eticket', 'taquilla', 'karaoke', 'bolos', 'billar', 'teatro', 'concierto', 'estanco', 'rumba', 'multiplex', 'pola', 'polas', 'guaro', 'trago', 'tragos', 'salida'],
  servicios: ['claro', 'movistar', 'tigo', 'wom', 'etb', 'enel', 'codensa', 'vanti', 'acueducto', 'epm', 'internet', 'une', 'recarga', 'gases del caribe', 'air e', 'triple a', 'datos', 'luz', 'agua', 'gas', 'celular'],
  compras: ['amazon', 'mercadolibre', 'mercado libre', 'mercado pago', 'falabella', 'zara', 'h&m', 'koaj', 'arturo calle', 'shein', 'temu', 'aliexpress', 'adidas', 'nike', 'studio f', 'pull&bear', 'bershka', 'ktronix', 'homecenter', 'homencenter', 'tennis', 'americanino', 'totto', 'panamericana', 'miniso', 'flamingo', 'dollarcity', 'ropa', 'zapatos', 'tenis', 'camisa', 'pantalon', 'regalo', 'regalos'],
  salud: ['drogueria', 'farmacia', 'cruz verde', 'farmatodo', 'cafam', 'eps', 'medic', 'odont', 'optica', 'laboratorio', 'smart fit', 'smartfit', 'bodytech', 'gimnasio', 'gym', 'peluqueria', 'barberia', 'spa', 'remedio', 'remedios', 'medicina', 'medicinas', 'pastillas'],
  envios: ['vaca', 'le pase', 'le envie', 'le mande', 'le preste', 'prestamo', 'a mi mama', 'a mi madre', 'a mi papa', 'a mi padre'],
};

const NIVELES = {
  alerta: 'Alerta',
  ojo: 'Ojo',
  dato: 'Dato',
  bien: 'Bien',
};

/* ---------------- Datos ---------------- */

function dbVacia() {
  return {
    version: 1,
    ajustes: { ingresoMensual: PLAN.ingresoMensual, metaAhorro: PLAN.metaAhorro },
    categorias: CATEGORIAS_BASE.map(c => ({ ...c, presupuesto: PLAN.topes[c.id] || 0 })),
    plan: 1,
    movimientos: [],
    reglas: [],
    avisosDudosos: [],
    ejemplo: false,
  };
}

function cargar() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.version === 1 && Array.isArray(d.movimientos)) {
      const base = dbVacia();
      const r = { ...base, ...d, ajustes: { ...base.ajustes, ...d.ajustes } };
      for (const c of base.categorias) if (!r.categorias.some(x => x.id === c.id)) r.categorias.splice(r.categorias.length - 1, 0, { ...c });
      if (!d.plan) {
        // Una sola vez: pone el plan en lo que no hayas cambiado tú.
        for (const c of r.categorias) if (!c.presupuesto && PLAN.topes[c.id]) c.presupuesto = PLAN.topes[c.id];
        if (!Number(r.ajustes.ingresoMensual)) r.ajustes.ingresoMensual = PLAN.ingresoMensual;
        if (Number(r.ajustes.metaAhorro) === 10) r.ajustes.metaAhorro = PLAN.metaAhorro;
        const env = r.categorias.find(c => c.id === 'envios');
        if (env) env.tipo = 'gusto';
        r.plan = 1;
        localStorage.setItem(KEY, JSON.stringify(r));
      }
      return r;
    }
  } catch (e) { /* datos dañados: se empieza de cero */ }
  return dbVacia();
}

let db = cargar();
let pidioPersistencia = false;

function guardar() {
  // Siempre más nueva que la versión que había, aunque el reloj de otro equipo vaya adelantado.
  db.actualizado = Math.max(Date.now(), (db.actualizado || 0) + 1);
  localStorage.setItem(KEY, JSON.stringify(db));
  programarSubida();
  reglasCache = null;
  if (!pidioPersistencia && navigator.storage && navigator.storage.persist) {
    pidioPersistencia = true;
    navigator.storage.persist().catch(() => {});
  }
}

const ui = {
  vista: 'inicio',
  mes: mesDe(hoy()),
  filtroCat: '',
  busca: '',
  preview: null,
};

/* ---------------- Utilidades ---------------- */

const $ = sel => document.querySelector(sel);
const fmt = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
const fmtN = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
const f = n => fmt.format(Math.round(n || 0)).replace(/ /g, ' ');
const pct = x => `${Math.round((x || 0) * 100)} %`;
const sum = arr => arr.reduce((s, m) => s + m.monto, 0);

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function hoy() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function mesDe(fecha) { return fecha.slice(0, 7); }
function partes(fecha) { const [y, m, d] = fecha.split('-').map(Number); return { y, m, d }; }
function diasEnMes(ym) { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); }
function mesMover(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function nombreMes(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' }).replace(' de ', ' ');
}
function diaSemana(fecha) { const { y, m, d } = partes(fecha); return new Date(y, m - 1, d).getDay(); }
function fechaLarga(fecha) {
  const { y, m, d } = partes(fecha);
  const s = new Date(y, m - 1, d).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function fechaCorta(fecha) {
  const { y, m, d } = partes(fecha);
  return new Date(y, m - 1, d).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
}
function nuevoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9&+]+/g, ' ').trim();
}

const RELLENO = new Set(['compra', 'compras', 'pago', 'pse', 'pos', 'cop', 'col', 'co', 'www', 'com', 'en', 'de', 'la', 'el', 'los', 'las', 'y', 'nu', 'tarjeta', 'debito', 'credito', 'internacional', 'nacional', 'enviaste', 'recibiste', 'envio', 'rides', 'dl', 'dlo', 'ks', 'bold', 'sa', 'sas']);
// Nombre corto del comercio: sirve para agrupar y para recordar categorías.
function clave(desc) {
  const t = norm(desc).split(' ').filter(w => w.length >= 2 && !/^\d+$/.test(w) && !RELLENO.has(w));
  return t.slice(0, 2).join(' ') || norm(desc).slice(0, 20);
}

function cat(id) { return db.categorias.find(c => c.id === id) || db.categorias.find(c => c.id === 'otros'); }
function nombreCat(id) { return cat(id)?.nombre || 'Otros'; }
function tipoCat(id) { return cat(id)?.tipo || 'necesidad'; }

let reglasCache = null;
function reglas() {
  if (reglasCache) return reglasCache;
  const ids = new Set(db.categorias.map(c => c.id));
  const propias = db.reglas.map(r => ({ p: norm(r.patron), cat: r.cat })).sort((a, b) => b.p.length - a.p.length);
  const base = [];
  for (const [c, lista] of Object.entries(PALABRAS)) for (const p of lista) base.push({ p: norm(p), cat: c });
  base.sort((a, b) => b.p.length - a.p.length);
  reglasCache = [...propias, ...base].filter(r => r.p && ids.has(r.cat));
  return reglasCache;
}
function categorizar(desc) {
  // Primero lo que tú corregiste, comparando el nombre corto del comercio (sin números de sucursal).
  const k = clave(desc);
  const propia = db.reglas.find(r => r.patron === k && r.cat !== 'ignorar' && db.categorias.some(c => c.id === r.cat));
  if (propia) return propia.cat;
  const t = ` ${norm(desc)} `;
  for (const r of reglas()) {
    if (r.p.length <= 4 ? t.includes(` ${r.p} `) : t.includes(r.p)) return r.cat;
  }
  return 'otros';
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('ver');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('ver'), 2600);
}

/* ---------------- Cálculos ---------------- */

function movsMes(ym) { return db.movimientos.filter(m => mesDe(m.fecha) === ym); }

function resumen(ym, hastaDia) {
  let ms = movsMes(ym);
  if (hastaDia) ms = ms.filter(m => partes(m.fecha).d <= hastaDia);
  const todos = ms.filter(m => m.tipo === 'gasto');
  // El efectivo que sacas sale de tu cuenta: cuenta completo en lo gastado (así «Te queda» cuadra con Nu).
  // Lo que pagas con ese efectivo va a su categoría (comida, transporte…) sin volver a sumarse,
  // y lo que todavía no has contado queda en «Efectivo sin detallar».
  const retiros = todos.filter(m => m.retiro);
  const gastos = todos.filter(m => !m.retiro);
  const ingresosMov = sum(ms.filter(m => m.tipo === 'ingreso' && !m.ajeno));
  const ingreso = Number(db.ajustes.ingresoMensual) || ingresosMov || 0;
  const gastado = sum(todos.filter(m => !m.efectivo));
  const porCat = {};
  for (const m of gastos) {
    const c = porCat[m.cat] || (porCat[m.cat] = { total: 0, n: 0 });
    c.total += m.monto;
    c.n += 1;
  }
  const sinDetallar = Math.max(0, sum(retiros) - sum(gastos.filter(m => m.efectivo && m.cat !== 'efectivo')));
  if (retiros.length) {
    if (sinDetallar > 0) porCat.efectivo = { total: sinDetallar, n: retiros.length };
    else delete porCat.efectivo;
  }
  const gustos = gastos.filter(m => tipoCat(m.cat) === 'gusto');
  // Lo que no sabes en qué se fue: lo sacado sin contar, menos lo que todavía tienes en el bolsillo.
  const sinContar = Math.max(0, sinDetallar - (esMesActual(ym) ? bolsillo() : 0));
  return { ms, gastos, ingreso, ingresosMov, gastado, porCat, gustos, totalGustos: sum(gustos), retiros, sinDetallar, sinContar };
}

// Lo que te debería quedar en efectivo: lo que te dieron en la mano menos lo que contaste que gastaste.
// En orden: nunca puede quedar negativo (si gastaste más efectivo del que sacaste, el resto vino de otro lado).
function bolsillo() {
  let s = 0;
  const ms = db.movimientos.filter(m => m.tipo === 'gasto' && (m.retiro || m.efectivo))
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.creado || 0) - (b.creado || 0));
  for (const m of ms) {
    if (m.retiro) s += Number(m.recibido ?? m.monto) || 0;
    else s -= m.monto;
    s = Math.max(0, s);
  }
  return s;
}

function porComercio(gastos) {
  const g = {};
  for (const m of gastos) {
    const k = clave(m.desc) || nombreCat(m.cat).toLowerCase();
    const x = g[k] || (g[k] = { k, total: 0, n: 0 });
    x.total += m.monto;
    x.n += 1;
  }
  return Object.values(g).sort((a, b) => b.total - a.total);
}

function esMesActual(ym) { return ym === mesDe(hoy()); }

function consejos(ym) {
  const r = resumen(ym);
  const L = [];
  if (!r.gastos.length) return L;
  const ing = r.ingreso;
  const meta = ing * (Number(db.ajustes.metaAhorro) || 0) / 100;
  const ordenCats = Object.entries(r.porCat).sort((a, b) => b[1].total - a[1].total);
  const actual = esMesActual(ym);
  const diaHoy = partes(hoy()).d;

  // 1. Meta de ahorro
  if (ing > 0) {
    const queda = ing - r.gastado;
    if (queda >= meta && meta > 0) {
      L.push({
        nivel: 'bien',
        titulo: actual ? 'Por ahora vas cumpliendo tu meta de ahorro' : 'Cumpliste tu meta de ahorro',
        texto: `Te quedan ${f(queda)} de ${f(ing)}. Tu meta es guardar ${f(meta)}. Pásala a una cajita de Nu apenas te paguen, así no la ves disponible y no te la gastas.`,
      });
    } else {
      const falta = meta - queda;
      const gustos = ordenCats.filter(([id]) => tipoCat(id) === 'gusto').slice(0, 3);
      const totG = gustos.reduce((s, [, v]) => s + v.total, 0);
      let plan = '';
      if (totG > 0 && falta > 0) {
        const partesPlan = gustos.map(([id, v]) => {
          const recorte = Math.min(v.total * 0.6, falta * v.total / totG);
          return `bajar ${nombreCat(id).toLowerCase()} de ${f(v.total)} a ${f(Math.round((v.total - recorte) / 1000) * 1000)}`;
        });
        plan = ` Para ahorrar ${f(meta)} tendrías que ${partesPlan.join(', ')}.`;
        const alcanza = gustos.reduce((s, [, v]) => s + Math.min(v.total * 0.6, falta * v.total / totG), 0);
        const mayor = ordenCats[0];
        if (alcanza < falta * 0.9 && mayor) plan += ` Con eso no alcanza: lo grande está en ${nombreCat(mayor[0]).toLowerCase()} (${f(mayor[1].total)}). Ahí es donde toca mirar primero.`;
      }
      L.push({
        nivel: queda < 0 ? 'alerta' : 'ojo',
        titulo: queda < 0 ? `Gastaste ${f(-queda)} más de lo que ganas` : `Te faltan ${f(falta)} para tu meta de ahorro`,
        texto: queda < 0
          ? `Este mes salieron ${f(r.gastado)} y entraron ${f(ing)}. Esa diferencia sale de ahorros o de deuda en la tarjeta, que cobra intereses.${plan}`
          : `Tu meta es guardar ${f(meta)} (${db.ajustes.metaAhorro} % de lo que ganas) y te quedan ${f(queda)}.${plan}`,
      });
    }
  } else {
    L.push({
      nivel: 'dato',
      titulo: 'Escribe cuánto ganas al mes',
      texto: 'En Ajustes pon tu ingreso mensual. Con eso te digo cuánto puedes gastar por día y si vas bien con el ahorro.',
    });
  }

  // 1b. Efectivo que sacaste y no has contado en qué se fue
  if (r.sinContar > 0) {
    L.push({
      nivel: 'ojo',
      titulo: `${f(r.sinContar)} en efectivo que no sé en qué se fue`,
      texto: `Este mes sacaste ${f(sum(r.retiros))} en efectivo. Cuéntame en qué se fue en Movimientos → Efectivo (puedes decirlo con la voz: «3.500 de bus, 10 mil en comida y me quedan 3.000»). Así cuenta en tus topes y te aviso a tiempo si te estás pasando.`,
    });
  }

  // 1c. Topes que se te van a acabar antes de que termine el mes
  if (actual) {
    for (const c of db.categorias) {
      const v = r.porCat[c.id];
      if (!c.presupuesto || !v || v.total > c.presupuesto) continue;
      const usado = v.total / c.presupuesto;
      if (usado >= 0.75 && usado > diaHoy / diasEnMes(ym) + 0.2) {
        const quedan = c.presupuesto - v.total, restan = diasEnMes(ym) - diaHoy + 1;
        L.push({
          nivel: 'ojo',
          titulo: `Ya usaste el ${pct(usado)} del tope de ${c.nombre.toLowerCase()}`,
          texto: `Vas en el día ${diaHoy} de ${diasEnMes(ym)} y te quedan ${f(quedan)} para ${c.nombre.toLowerCase()}: unos ${f(quedan / restan)} por día.`,
        });
      }
    }
  }

  // 2. Gustos frente al ingreso (regla 50/30/20)
  if (ing > 0 && r.totalGustos > 0) {
    const pg = r.totalGustos / ing;
    const topGustos = ordenCats.filter(([id]) => tipoCat(id) === 'gusto').slice(0, 2).map(([id, v]) => `${nombreCat(id).toLowerCase()} (${f(v.total)})`);
    if (pg > 0.3) {
      L.push({
        nivel: pg > 0.4 ? 'alerta' : 'ojo',
        titulo: `Los gustos se llevan el ${pct(pg)} de lo que ganas`,
        texto: `Comida afuera, domicilios, salidas, compras y suscripciones suman ${f(r.totalGustos)}. Lo sano es que no pasen del 30 % (${f(ing * 0.3)}). Lo que más pesa: ${topGustos.join(' y ')}.`,
      });
    } else {
      L.push({
        nivel: 'bien',
        titulo: `Los gustos van en ${pct(pg)} de tu ingreso`,
        texto: `Están por debajo del 30 % recomendado (${f(ing * 0.3)}). Sigue así.`,
      });
    }
  }

  // 3. Presupuestos excedidos
  for (const c of db.categorias) {
    const v = r.porCat[c.id];
    if (c.presupuesto > 0 && v && v.total > c.presupuesto) {
      L.push({
        nivel: 'alerta',
        titulo: `Te pasaste en ${c.nombre.toLowerCase()}`,
        texto: `Gastaste ${f(v.total)} y tu tope era ${f(c.presupuesto)}: ${f(v.total - c.presupuesto)} de más en ${v.n} ${v.n === 1 ? 'compra' : 'compras'}.`,
      });
    }
  }

  // 4. Gastos hormiga
  const peq = r.gastos.filter(m => m.monto <= HORMIGA);
  if (peq.length >= 8) {
    const s = sum(peq);
    const top = porComercio(peq).sort((a, b) => b.n - a.n).slice(0, 3).map(x => `${x.k} (${x.n} veces)`);
    L.push({
      nivel: 'ojo',
      titulo: `${peq.length} gastos pequeños suman ${f(s)}`,
      texto: `Cada uno es de ${f(HORMIGA)} o menos y parece poco, pero juntos son el ${pct(s / r.gastado)} de todo lo que gastaste. Los que más se repiten: ${top.join(', ')}.`,
    });
  }

  // 5. Domicilios
  const dom = r.porCat.domicilios;
  if (dom && dom.n >= 4) {
    L.push({
      nivel: 'ojo',
      titulo: `Pediste ${dom.n} domicilios`,
      texto: `Sumaron ${f(dom.total)}, unos ${f(dom.total / dom.n)} cada uno. Si la mitad de esas veces cocinas o llevas almuerzo, te ahorras cerca de ${f(dom.total / 2)} al mes.`,
    });
  }

  // 5b. Envíos a personas: suelen esconder comida, salidas o vacas con amigos
  const env = r.porCat.envios;
  if (env && env.total >= r.gastado * 0.2) {
    const top = porComercio(r.gastos.filter(m => m.cat === 'envios')).slice(0, 3).map(x => `${x.k} (${f(x.total)})`);
    L.push({
      nivel: 'ojo',
      titulo: `El ${pct(env.total / r.gastado)} de lo que gastaste fueron envíos a personas`,
      texto: `Hiciste ${env.n} envíos por ${f(env.total)}. Los más grandes: ${top.join(', ')}. Toca cada uno en Movimientos y ponle para qué fue (comida, salidas, arriendo…): así ves en qué se va de verdad y la app lo recuerda para la próxima.`,
    });
  }

  // 6. Fines de semana
  const finde = r.gustos.filter(m => [0, 5, 6].includes(diaSemana(m.fecha)));
  const sf = sum(finde);
  if (r.totalGustos > 0 && finde.length >= 4 && sf / r.totalGustos >= 0.5) {
    const semanas = Math.max(1, Math.round((actual ? diaHoy : diasEnMes(ym)) / 7));
    const porFinde = sf / semanas;
    L.push({
      nivel: 'ojo',
      titulo: `El ${pct(sf / r.totalGustos)} de tus gustos fue de viernes a domingo`,
      texto: `Los fines de semana se te fueron ${f(sf)}, unos ${f(porFinde)} cada uno. Antes de salir decide un tope (por ejemplo ${f(Math.round(porFinde * 0.7 / 5000) * 5000)}), pásalo al bolsillo y deja el resto guardado en una cajita.`,
    });
  }

  // 7. Suscripciones
  const subs = r.gastos.filter(m => m.cat === 'suscripciones');
  if (subs.length) {
    const s = sum(subs);
    const nombres = [...new Set(subs.map(m => clave(m.desc)))].join(', ');
    L.push({
      nivel: 'dato',
      titulo: `Pagas ${f(s)} en suscripciones`,
      texto: `${nombres}. Al año son ${f(s * 12)}. Revisa cuáles usaste de verdad este mes y cancela las demás; siempre puedes volver a activarlas.`,
    });
  }

  // 8. Comparación con el mes anterior (hasta el mismo día si el mes va en curso)
  const prev = resumen(mesMover(ym, -1), actual ? diaHoy : 0);
  if (prev.gastos.length && !(actual && diaHoy < 7)) {
    const subidas = [];
    for (const [id, v] of ordenCats) {
      const antes = prev.porCat[id]?.total || 0;
      if (v.total - antes >= 30000 && (antes === 0 || v.total / antes >= 1.25)) subidas.push({ id, ahora: v.total, antes });
    }
    if (subidas.length) {
      const s = subidas.slice(0, 2).map(x => `${nombreCat(x.id).toLowerCase()} (${f(x.antes)} → ${f(x.ahora)})`);
      L.push({
        nivel: 'ojo',
        titulo: 'Gastaste más que el mes pasado en algunas cosas',
        texto: `${actual ? 'Comparando hasta el mismo día del mes: ' : ''}${s.join(' y ')}.`,
      });
    }
    const dif = r.gastado - prev.gastado;
    if (dif < -20000) {
      L.push({
        nivel: 'bien',
        titulo: `Vas ${f(-dif)} por debajo del mes pasado`,
        texto: actual ? `A esta altura del mes pasado llevabas ${f(prev.gastado)}; hoy llevas ${f(r.gastado)}.` : `El mes pasado gastaste ${f(prev.gastado)} y este ${f(r.gastado)}.`,
      });
    }
  }

  // 9. Dónde más se va la plata
  const top = porComercio(r.gastos)[0];
  if (top && top.n >= 3) {
    L.push({
      nivel: 'dato',
      titulo: `Donde más se te va la plata: ${top.k}`,
      texto: `${top.n} veces, ${f(top.total)} en total (${pct(top.total / r.gastado)} de lo que gastaste).`,
    });
  }

  const orden = { alerta: 0, ojo: 1, dato: 2, bien: 3 };
  return L.sort((a, b) => orden[a.nivel] - orden[b.nivel]);
}

function textoParaClaude(ym) {
  const r = resumen(ym);
  const prev = resumen(mesMover(ym, -1));
  const actual = esMesActual(ym);
  const lineas = [];
  lineas.push(`Resumen de mis finanzas: ${nombreMes(ym)}${actual ? ` (va hasta el día ${partes(hoy()).d} de ${diasEnMes(ym)})` : ''}`);
  lineas.push(`Ingreso del mes: ${f(r.ingreso)}`);
  lineas.push(`Total gastado: ${f(r.gastado)}${r.ingreso ? ` (${pct(r.gastado / r.ingreso)} del ingreso)` : ''}`);
  lineas.push(`Meta de ahorro: ${db.ajustes.metaAhorro} % del ingreso`);
  lineas.push('', 'Gasto por categoría:');
  for (const [id, v] of Object.entries(r.porCat).sort((a, b) => b[1].total - a[1].total)) {
    const p = cat(id).presupuesto;
    lineas.push(`- ${nombreCat(id)} (${tipoCat(id)}): ${f(v.total)} en ${v.n} compras${p ? `, tope ${f(p)}` : ''}`);
  }
  lineas.push('', 'Comercios donde más gasto:');
  for (const x of porComercio(r.gastos).slice(0, 10)) lineas.push(`- ${x.k}: ${f(x.total)} (${x.n} veces)`);
  if (prev.gastos.length) {
    lineas.push('', `Mes anterior (${nombreMes(mesMover(ym, -1))}): gasté ${f(prev.gastado)}.`);
    for (const [id, v] of Object.entries(prev.porCat).sort((a, b) => b[1].total - a[1].total).slice(0, 6)) {
      lineas.push(`- ${nombreCat(id)}: ${f(v.total)}`);
    }
  }
  lineas.push('', 'Gano poco y quiero ahorrar. ¿En qué estoy gastando de más, qué me recomiendas recortar primero y cuánto, con montos concretos para el próximo mes?');
  return lineas.join('\n');
}

/* ---------------- Lectura de extractos ---------------- */

const MESES = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12 };
const RE_ISO = /\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/;
const RE_NUM = /\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})\b/;
const RE_TXT = /\b(\d{1,2})\s*(?:de\s+)?(ene(?:ro)?|feb(?:rero)?|mar(?:zo)?|abr(?:il)?|may(?:o)?|jun(?:io)?|jul(?:io)?|ago(?:sto)?|sep(?:t(?:iembre)?)?|set(?:iembre)?|oct(?:ubre)?|nov(?:iembre)?|dic(?:iembre)?)\.?(?:\s*(?:de\s+|,\s*)?(20\d{2}))?(?![a-záéíóúñ])/i;
const RE_MONTO = /[-+]?\s?\$\s?-?\s?\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?(?!\d)|[-+]?(?<![\d.,])\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?(?![\d.])/g;
const RE_SALTAR = /saldo|total|pago m[ií]nimo|cupo|fecha l[ií]mite|fecha de corte|fecha de pago|tasa|per[ií]odo|intereses? (?:corrientes|de mora)? ?(?:del|al) per|resumen|p[aá]gina|cuota de manejo exonerada/i;
const RE_PAGO_TARJETA = /pago (?:de |a )(?:la |tu )?tarjeta|pago recibido|gracias por tu pago|abono a (?:la )?tarjeta|pago nu\b/i;
const RE_REEMBOLSO = /reembolso realizado|monto reembolsado|reembolso|reversi[oó]n/i;
const MESES_RE = 'ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic';
const RE_INGRESO = /recibiste|transferencia recibida|te enviaron|n[oó]mina|salario|sueldo|consignaci[oó]n|dep[oó]sito|abono\b|rendimientos?|devoluci[oó]n|reembolso/i;

function valorMonto(txt) {
  let s = txt.replace(/[\s$+]/g, '');
  const neg = s.includes('-');
  s = s.replace(/-/g, '');
  const dec = s.match(/[.,](\d{1,2})$/);
  let entero = dec ? s.slice(0, -dec[0].length) : s;
  entero = entero.replace(/[.,]/g, '');
  const v = Number(entero) + (dec ? Number(dec[1]) / (dec[1].length === 1 ? 10 : 100) : 0);
  return { valor: Math.round(v), neg };
}

function anioDocumento(texto) {
  // Primero el año que va junto a un mes ("NOV 2026"); si no hay, el más repetido entre años creíbles
  // (así no confunde números de teléfono como "01 800 917 2000").
  const actual = new Date().getFullYear();
  const valido = y => y >= actual - 5 && y <= actual + 1;
  const conMes = [...texto.matchAll(new RegExp('(?:' + MESES_RE + ')[a-záéíóú]*\\.?\\s+(?:de\\s+)?(20\\d{2})\\b', 'gi'))].map(m => Number(m[1])).filter(valido);
  if (conMes.length) return conMes.sort((a, b) => conMes.filter(v => v === b).length - conMes.filter(v => v === a).length)[0];
  const conteo = {};
  for (const m of texto.matchAll(/\b(20\d{2})\b/g)) if (valido(Number(m[1]))) conteo[m[1]] = (conteo[m[1]] || 0) + 1;
  const mejor = Object.entries(conteo).sort((a, b) => b[1] - a[1])[0];
  return mejor ? Number(mejor[0]) : new Date().getFullYear();
}

function buscarFecha(linea, anioDoc) {
  let m, y, mes, d, idx, len;
  if ((m = linea.match(RE_ISO))) { [y, mes, d] = [m[1], m[2], m[3]].map(Number); }
  else if ((m = linea.match(RE_NUM))) { d = Number(m[1]); mes = Number(m[2]); y = Number(m[3]); if (y < 100) y += 2000; }
  else if ((m = linea.match(RE_TXT))) { d = Number(m[1]); mes = MESES[m[2].toLowerCase().slice(0, 3)] || MESES[m[2].toLowerCase()]; y = m[3] ? Number(m[3]) : 0; }
  else return null;
  if (!mes || mes > 12 || !d || d > 31) return null;
  idx = m.index; len = m[0].length;
  if (!y) {
    y = anioDoc;
    const tentativa = `${y}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (tentativa > hoy()) y -= 1;
  }
  return { fecha: `${y}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`, idx, len };
}

function existentes() {
  return new Set(db.movimientos.map(m => `${m.fecha}|${m.monto}|${norm(m.desc)}`));
}

function limpiarDesc(desc) {
  return desc.replace(/^compra en\s+/i, '').replace(/\s+con tarjeta d[eé]bito$/i, '').replace(/^pago a\s+/i, '').trim();
}

function leerTexto(texto) {
  // Pie de página de Nu que a veces queda pegado a un movimiento.
  texto = texto.replace(/Nu Colombia Compa[ñn][íi]a de Financiamiento S\.?A\.?/g, ' ')
    .replace(new RegExp('(\\d{1,2} (?:' + MESES_RE + ')\\.?)(?=[A-Z])', 'gi'), '$1 ');
  // Nombre del titular ("Hola, Omar Darío") para reconocer plata entre tus propias cuentas.
  const hola = texto.match(/Hola,\s*([^\n]+)/);
  const titular = hola ? norm(hola[1]) : '';
  if (titular) db.ajustes.titular = titular; // para reconocer en los avisos lo que te pasas a ti mismo
  const modoCuenta = (texto.match(/\+\s?\$/g) || []).length >= 1 && (texto.match(/-\s?\$/g) || []).length >= 3;
  const anioDoc = anioDocumento(texto);
  const ya = existentes();
  const aMano = db.movimientos.filter(m => m.origen !== 'extracto' && m.origen !== 'ejemplo' && m.tipo === 'gasto' && !m.efectivo);
  const emparejados = new Set();
  const vistos = new Set();
  const filas = [];
  for (const bruta of texto.split(/\r?\n/)) {
    const linea = bruta.replace(/\s+/g, ' ').trim();
    if (linea.length < 6) continue;
    const fe = buscarFecha(linea, anioDoc);
    if (!fe) continue;
    const resto = (linea.slice(0, fe.idx) + ' ' + linea.slice(fe.idx + fe.len)).trim();
    const montos = [...resto.matchAll(RE_MONTO)];
    if (!montos.length) continue;
    const primero = montos[0];
    const { valor, neg } = valorMonto(primero[0]);
    if (!valor) continue;
    let desc = resto.slice(0, primero.index).replace(/\s+/g, ' ').trim();
    if (!/[a-z]/i.test(desc)) desc = resto.slice(primero.index + primero[0].length).replace(RE_MONTO, ' ').replace(/\s+/g, ' ').trim();
    desc = desc.replace(/^[-–:·|\s]+|[-–:·|\s]+$/g, '').slice(0, 80);
    if (!desc || RE_SALTAR.test(desc)) continue;

    let tipo = 'gasto';
    let incluir = true;
    let nota = '', ajusta = null, retiroImp = false;
    // En la cuenta de ahorros cada valor trae su signo: lo que sale (-) es gasto y lo que entra (+) es ingreso.
    if (modoCuenta) tipo = neg ? 'gasto' : 'ingreso';
    else if (RE_PAGO_TARJETA.test(desc)) { incluir = false; nota = 'Pago a la tarjeta'; tipo = 'ingreso'; }
    else if (RE_INGRESO.test(desc) || neg) { tipo = 'ingreso'; if (neg) { incluir = false; nota = 'Parece un pago o devolución'; } }

    const k = `${fe.fecha}|${valor}|${norm(desc)}`;
    if (ya.has(k)) { incluir = false; nota = 'Ya lo tenías guardado'; }
    else if (incluir) {
      const dias = x => new Date(x + 'T12:00').getTime() / 864e5;
      const par = aMano.find(m => !emparejados.has(m.id) && m.monto === valor && Math.abs(dias(m.fecha) - dias(fe.fecha)) <= 3);
      if (par && (modoCuenta ? neg : true)) { emparejados.add(par.id); incluir = false; nota = 'Ya lo anotaste a mano'; }
      else if (!modoCuenta || neg) {
        const est = parDolar(valor, fe.fecha, emparejados);
        if (est) { emparejados.add(est.id); incluir = false; ajusta = est.id; nota = `Lo anotaste en dólares (${usdTxt(est.usd)}): lo ajusto a este cobro`; }
      }
    }
    if (vistos.has(k)) continue;
    vistos.add(k);

    const envio = /^enviaste a\b/i.test(desc);
    const recibo = /^recibiste de\b/i.test(desc);
    if (titular && envio && incluir && norm(desc).includes(titular)) { retiroImp = true; nota = 'A tu propia cuenta: lo cuento como efectivo que sacaste'; }
    else if (titular && (envio || recibo) && norm(desc).includes(titular)) { incluir = false; nota = 'Entre tus propias cuentas'; }
    else if (RE_REEMBOLSO.test(desc) && !neg) { tipo = 'ingreso'; nota = 'reembolso'; }
    else if (recibo && incluir) nota = 'Si no es tu sueldo, no cuenta como ingreso';
    desc = limpiarDesc(desc);
    let c = 'ingreso';
    if (tipo === 'gasto') { c = categorizar(desc); if (c === 'otros' && envio) c = 'envios'; }
    if (retiroImp) c = 'efectivo';
    if (incluir && tipo === 'gasto' && (db.reembolsos || []).some(r => r.pendiente && r.monto === valor && diaNum(r.fecha) - diaNum(fe.fecha) >= 0 && diaNum(r.fecha) - diaNum(fe.fecha) <= 5)) { incluir = false; nota = 'Nu te la devolvió'; }
    if (incluir && esIgnorada(desc)) { incluir = false; nota = 'La desmarcaste antes'; }

    filas.push({ fecha: fe.fecha, desc, monto: valor, tipo, cat: c, incluir, nota, cambiada: false, ajusta, retiro: retiroImp });
  }
  // Un reembolso anula el cobro del mismo valor que vino antes (Nu lo hace mucho con Uber).
  const quitar = new Set();
  filas.forEach((x, i) => {
    if (x.nota !== 'reembolso') return;
    quitar.add(i);
    for (let j = i - 1; j >= 0; j--) {
      const y = filas[j];
      if (!quitar.has(j) && y.tipo === 'gasto' && y.monto === x.monto) { quitar.add(j); break; }
    }
  });
  return filas.filter((_, i) => !quitar.has(i)).sort((a, b) => a.fecha.localeCompare(b.fecha));
}

async function pdfATexto(archivo, claveInicial) {
  let intento = 0;
  const pdfjs = await import(PDFJS + 'pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
  const datos = new Uint8Array(await archivo.arrayBuffer());
  const tarea = pdfjs.getDocument({ data: datos });
  tarea.onPassword = (actualizar, razon) => {
    if (claveInicial && intento++ === 0) return actualizar(claveInicial);
    const clave = prompt(razon === 2
      ? 'Esa clave no funcionó. Intenta de nuevo:'
      : 'Este extracto tiene clave. Escríbela (la que te indicó Nu en el correo del extracto):');
    if (clave === null) tarea.destroy(); else actualizar(clave);
  };
  const pdf = await tarea.promise;
  const lineas = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const pagina = await pdf.getPage(p);
    const contenido = await pagina.getTextContent();
    const grupos = [];
    for (const it of contenido.items) {
      if (!it.str || !it.str.trim()) continue;
      const x = it.transform[4], y = it.transform[5];
      let g = grupos.find(g => Math.abs(g.y - y) <= 3);
      if (!g) { g = { y, items: [] }; grupos.push(g); }
      g.items.push({ x, s: it.str });
    }
    grupos.sort((a, b) => b.y - a.y);
    for (const g of grupos) lineas.push(g.items.sort((a, b) => a.x - b.x).map(i => i.s).join(' '));
  }
  return lineas.join('\n');
}

/* ---------------- Vistas ---------------- */

const vista = $('#vista');

function mesNav() {
  const sig = mesMover(ui.mes, 1) > mesDe(hoy());
  return `<div class="mesnav">
    <button type="button" data-acc="mes-ant" aria-label="Mes anterior">‹</button>
    <strong>${esc(nombreMes(ui.mes))}</strong>
    <button type="button" data-acc="mes-sig" aria-label="Mes siguiente" ${sig ? 'disabled' : ''}>›</button>
  </div>`;
}

function avisoEjemplo() {
  return db.ejemplo ? `<div class="aviso-ejemplo"><span>Estás viendo datos de ejemplo.</span><button type="button" class="btn" data-acc="quitar-ejemplo">Quitar ejemplo</button></div>` : '';
}

function vInicio() {
  const r = resumen(ui.mes);
  const actual = esMesActual(ui.mes);
  const dias = diasEnMes(ui.mes);
  const diaHoy = partes(hoy()).d;
  let html = avisoEjemplo() + cajaRapida() + notaLector() + mesNav();
  const nd = (db.avisosDudosos || []).length;
  const ncaj = (db.avisosDudosos || []).filter(x => x.motivo === 'cajita').length;
  if (ncaj) html += `<a class="nota ojo" href="#movimientos" style="display:block;text-decoration:none;color:inherit">${ncaj === 1 ? 'Nu te avisó un movimiento de tu cajita' : `Nu te avisó ${ncaj} movimientos de tu cajita`}: dime si era plata tuya o de tus papás en Movimientos.</a>`;
  if (nd - ncaj) html += `<a class="nota ojo" href="#movimientos" style="display:block;text-decoration:none;color:inherit">${nd - ncaj === 1 ? 'Hay un aviso de Nu' : `Hay ${nd - ncaj} avisos de Nu`} que no anoté porque no lo entendí. Míralo en Movimientos.</a>`;

  if (!db.movimientos.length) {
    return html + (cajita() || db.saldoNu ? tarjetaPlata() : '') + `<div class="card vacio">
      <h2>Empieza aquí</h2>
      <p>Anota tus gastos con el botón + o sube tu extracto de Nu en la pestaña Extracto.</p>
      <p>Antes, en Ajustes, escribe cuánto ganas al mes.</p>
      <div class="acciones" style="justify-content:center">
        <a class="btn" href="#ajustes">Ir a Ajustes</a>
        <button type="button" class="btn" data-acc="ejemplo">Ver con datos de ejemplo</button>
      </div>
    </div>`;
  }

  const ing = r.ingreso;
  const queda = ing - r.gastado;
  const meta = ing * (Number(db.ajustes.metaAhorro) || 0) / 100;
  const ancho = ing ? Math.min(100, r.gastado / ing * 100) : 0;
  const marca = ing ? Math.max(0, Math.min(100, (ing - meta) / ing * 100)) : 0;

  html += `<section class="card hero" aria-label="Resumen del mes">`;
  if (ing) {
    html += `<p class="etiqueta">${queda >= 0 ? 'Te queda' : 'Te pasaste por'}</p>
      <p class="cifra ${queda < 0 ? 'neg' : ''}">${f(Math.abs(queda))}</p>
      <div class="fila"><span>Ingreso <b>${f(ing)}</b></span><span>Gastado <b>${f(r.gastado)}</b></span></div>
      ${db.ajustes.ingresoMensual && r.ingresosMov ? `<p class="small muted" style="margin:8px 0 0">Además te entraron ${f(r.ingresosMov)} que no cuento como sueldo.</p>` : ''}
      <div class="barra" role="img" aria-label="Llevas gastado el ${Math.round(r.gastado / ing * 100)} por ciento de tu ingreso">
        <i class="${r.gastado > ing - meta ? 'excedido' : ''}" style="width:${ancho}%"></i>
        ${meta > 0 ? `<span class="marca" style="left:calc(${marca}% - 1px)" title="Límite para cumplir tu meta de ahorro"></span>` : ''}
      </div>
      <div class="leyenda-barra"><span>${pct(r.gastado / ing)} gastado</span>${meta > 0 ? `<span>Raya: límite para ahorrar ${f(meta)}</span>` : ''}</div>
      ${actual ? '<button type="button" class="enlace cuadrar" data-acc="cuadrar">¿No cuadra con lo que dice Nu?</button>' : ''}`;
  } else {
    html += `<p class="etiqueta">Gastado este mes</p><p class="cifra">${f(r.gastado)}</p>
      <p class="small muted">Escribe tu ingreso en <a href="#ajustes">Ajustes</a> para ver cuánto te queda.</p>`;
  }
  html += `</section>`;

  if (actual && ing) {
    const restantes = dias - diaHoy + 1;
    const disponible = ing - meta - r.gastado;
    if (disponible > 0) {
      html += `<div class="nota">Para cumplir tu meta de ahorro puedes gastar <b>${f(disponible / restantes)} por día</b> en los ${restantes} ${restantes === 1 ? 'día' : 'días'} que quedan del mes.</div>`;
    } else {
      html += `<div class="nota alerta">Ya gastaste lo que tenías disponible si quieres ahorrar ${f(meta)} este mes. De aquí al ${dias} intenta gastar solo en lo necesario.</div>`;
    }
    if (diaHoy >= 10 && diaHoy < dias) {
      const proy = r.gastado / diaHoy * dias;
      const clase = proy > ing ? 'alerta' : proy > ing - meta ? 'ojo' : 'bien';
      html += `<div class="nota ${clase}">A este ritmo terminarás el mes gastando <b>${f(proy)}</b>${proy > ing ? `, ${f(proy - ing)} más de lo que ganas` : ''}.</div>`;
    }
  }

  if (actual) html += tarjetaPlata();

  const cats = Object.entries(r.porCat).sort((a, b) => b[1].total - a[1].total);
  if (cats.length) {
    const max = cats[0][1].total;
    html += `<section class="card"><h2>En qué se te va</h2>`;
    for (const [id, v] of cats) {
      const c = cat(id);
      const p = c.presupuesto || 0;
      const exc = p > 0 && v.total > p;
      const w = p > 0 ? Math.min(100, v.total / p * 100) : v.total / max * 100;
      const sub = p > 0
        ? (exc ? `<span class="chip alerta">Excedido por ${f(v.total - p)}</span>` : `<span>Tope ${f(p)} · quedan ${f(p - v.total)}</span>`)
        : `<span>${ing ? `${pct(v.total / ing)} de tu ingreso` : ''}</span>`;
      html += `<button type="button" class="cat" data-acc="ver-cat" data-cat="${esc(id)}">
        <span class="linea"><span class="nombre">${esc(c.nombre)}</span><span class="valor">${f(v.total)}</span></span>
        <span class="barra" aria-hidden="true"><i class="${exc ? 'excedido' : ''}" style="width:${w}%"></i></span>
        <span class="sub"><span>${v.n} ${v.n === 1 ? 'compra' : 'compras'}</span>${sub}</span>
      </button>`;
    }
    html += `</section>`;

    const grandes = [...r.gastos].sort((a, b) => b.monto - a.monto).slice(0, 5);
    html += `<h2 class="seccion-titulo">Los gastos más grandes</h2>` + grandes.map(filaMov).join('');
  } else {
    html += `<div class="card vacio"><p>No hay gastos en ${esc(nombreMes(ui.mes))}.</p></div>`;
  }
  return html;
}

function filaMov(m) {
  const ingreso = m.tipo === 'ingreso';
  return `<button type="button" class="mov" data-acc="editar" data-id="${esc(m.id)}">
    <span class="txt"><span class="desc">${esc(m.desc || nombreCat(m.cat))}</span>
    <span class="meta">${m.retiro ? 'Sacaste efectivo' : ingreso ? (m.ajeno ? 'Plata de tu familia' : 'Ingreso') : esc(nombreCat(m.cat))} · ${esc(fechaCorta(m.fecha))}${m.efectivo ? ' · en efectivo' : ''}${m.usd ? ' · ' + usdTxt(m.usd) : ''}</span></span>
    <span class="monto ${ingreso ? 'ingreso' : ''}">${ingreso ? '+' : ''}${f(m.monto)}</span>
  </button>`;
}

function vMovimientos() {
  let ms = movsMes(ui.mes);
  if (ui.filtroCat === 'ingreso') ms = ms.filter(m => m.tipo === 'ingreso');
  else if (ui.filtroCat === 'en-efectivo') ms = ms.filter(m => m.retiro || m.efectivo);
  else if (ui.filtroCat) ms = ms.filter(m => m.tipo === 'gasto' && m.cat === ui.filtroCat);
  const q = norm(ui.busca);
  if (q) ms = ms.filter(m => norm(m.desc).includes(q));
  ms.sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.creado || 0) - (a.creado || 0));

  let html = avisoEjemplo() + tarjetaDudosos() + tarjetaEfectivo() + mesNav();
  html += `<div class="filtros">
    <input type="search" id="busca" placeholder="Buscar" value="${esc(ui.busca)}" aria-label="Buscar por descripción">
    <select id="filtroCat" aria-label="Filtrar por categoría">
      <option value="">Todo</option>
      <option value="ingreso" ${ui.filtroCat === 'ingreso' ? 'selected' : ''}>Ingresos</option>
      <option value="en-efectivo" ${ui.filtroCat === 'en-efectivo' ? 'selected' : ''}>Efectivo</option>
      ${db.categorias.map(c => `<option value="${esc(c.id)}" ${ui.filtroCat === c.id ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}
    </select>
  </div>`;

  if (!ms.length) return html + `<div class="card vacio"><p>No hay movimientos ${q || ui.filtroCat ? 'con ese filtro' : 'este mes'}.</p></div>`;

  const gastos = ms.filter(m => m.tipo === 'gasto');
  // Sin filtro, el total es lo que salió de tu cuenta (lo pagado en efectivo ya está en el retiro).
  const totalFiltro = sum(gastos.filter(m => ui.filtroCat ? !m.retiro || ui.filtroCat === 'en-efectivo' : !m.efectivo));
  html += `<p class="total-filtro">${ms.length} ${ms.length === 1 ? 'movimiento' : 'movimientos'}${gastos.length ? ` · ${f(totalFiltro)} en gastos` : ''}</p>`;
  let dia = '';
  for (const m of ms) {
    if (m.fecha !== dia) { dia = m.fecha; html += `<div class="dia">${esc(fechaLarga(dia))}</div>`; }
    html += filaMov(m);
  }
  return html;
}

function tarjetaDudosos() {
  const L = db.avisosDudosos || [];
  if (!L.length) return '';
  return `<section class="card dudosos" aria-label="Avisos de Nu que no anoté">
    <h2>Avisos de Nu que no anoté</h2>
    <p class="small muted">${L.every(x => x.motivo === 'cajita') ? 'Nu te avisó movimientos de tu cajita. Dime de quién era la plata y la anoto en la cajita: no cuenta como gasto.' : 'Traen un valor, pero no dicen claramente que enviaste, recibiste, compraste o sacaste plata. Si alguno fue plata tuya, anótalo con un toque.'}</p>
    ${L.map((x, k) => x.motivo === 'cajita' ? `<div class="dudoso">
      <p class="small">Nu habla de tu cajita: «${esc(x.texto)}» · ${esc(fechaCorta(fechaLocal(x.creado)))}. ¿Qué pasó con esos ${f(x.monto)}?</p>
      <div class="rapido-acc">
        ${x.sale ? '' : `<button type="button" class="btn" data-acc="dudoso-cajita" data-i="${k}" data-parte="mia" data-signo="1">Guardé plata mía</button>
        <button type="button" class="btn" data-acc="dudoso-cajita" data-i="${k}" data-parte="papas" data-signo="1">Guardé plata de mis papás</button>`}
        ${x.envio ? `<button type="button" class="btn" data-acc="dudoso-cajita-envio" data-i="${k}">Se lo envié a alguien</button>` : ''}
        <button type="button" class="btn" data-acc="dudoso-cajita" data-i="${k}" data-parte="mia" data-signo="-1">Saqué de lo mío</button>
        <button type="button" class="btn" data-acc="dudoso-cajita" data-i="${k}" data-parte="papas" data-signo="-1">Saqué de lo de mis papás</button>
        ${x.sale ? `<button type="button" class="btn" data-acc="dudoso-cajita" data-i="${k}" data-parte="mia" data-signo="1">No, guardé plata mía</button><button type="button" class="btn" data-acc="dudoso-cajita" data-i="${k}" data-parte="papas" data-signo="1">No, guardé plata de mis papás</button>` : ''}
        <button type="button" class="btn" data-acc="dudoso-quitar" data-i="${k}">No era nada</button>
      </div>
    </div>` : `<div class="dudoso">
      <p class="small">${x.motivo === 'ignorada' ? `Antes marcaste «${esc(clave(x.desc || ''))}» para no contarlo (p. ej. si era con plata de tu papá). ¿Esta vez fue tuyo? ` : ''}«${esc(x.texto)}» · ${esc(fechaCorta(fechaLocal(x.creado)))}</p>
      <div class="rapido-acc">
        <button type="button" class="btn" data-acc="dudoso-gasto" data-i="${k}">Gasté ${f(x.monto)}</button>
        <button type="button" class="btn" data-acc="dudoso-ingreso" data-i="${k}">Me entró</button>
        <button type="button" class="btn" data-acc="dudoso-quitar" data-i="${k}">No era nada</button>
      </div>
    </div>`).join('')}
  </section>`;
}

function anotarDudosoCajita(k, parte, signo) {
  const x = (db.avisosDudosos || [])[k];
  if (!x) return;
  const desc = signo < 0 ? 'Sacaste de la cajita' : parte === 'papas' ? 'Plata de tus papás a la cajita' : 'Pasaste a la cajita';
  const r = moverCajita(signo * x.monto, parte, desc, fechaLocal(x.creado), 'aviso', { aviso: x.n, creado: x.creado });
  if (r.error) { alert(r.error); return; }
  db.avisosDudosos.splice(k, 1);
  guardar(); render();
  toast(signo < 0 ? `Anoté ${f(x.monto)} que sacaste de la cajita` : `Anoté ${f(x.monto)} a la cajita ${nombreParte(parte)}`);
}

// «Enviaste $30.000 a Juan desde tu cajita»: sale de tu parte de la cajita y es un envío (gasto), no pasa por Nu.
function anotarEnvioCajita(k) {
  const x = (db.avisosDudosos || [])[k];
  if (!x) return;
  const quien = (x.texto.match(/\ba\s+([^|.]+?)\s+(?:desde|de)\s+tu\s+cajita/i) || [])[1] || '';
  const desc = quien ? 'Enviaste a ' + nombreAviso(limpiarDesc(quien.trim())) : 'Envío desde la cajita';
  const r = moverCajita(-x.monto, 'mia', 'Envío desde la cajita', fechaLocal(x.creado), 'aviso', { aviso: x.n, creado: x.creado });
  if (r.error) { alert(r.error); return; }
  db.movimientos.push({ id: nuevoId(), tipo: 'gasto', monto: x.monto, cat: catEnvio(desc), desc, fecha: fechaLocal(x.creado), origen: 'aviso', aviso: x.n, creado: x.creado });
  db.avisosDudosos.splice(k, 1);
  guardar(); render();
  toast(`Anoté el envío de ${f(x.monto)} desde la cajita`);
}

function anotarDudoso(k, tipo) {
  const x = (db.avisosDudosos || [])[k];
  if (!x) return;
  const a = entenderAviso(x.texto, x.creado, true) || {};
  const m = { id: nuevoId(), tipo, monto: x.monto, cat: tipo === 'ingreso' ? 'ingreso' : (a.cat && a.cat !== 'ingreso' ? a.cat : 'otros'),
    desc: tipo === 'ingreso' ? (a.tipo === 'ingreso' ? a.desc : 'Ingreso') : (a.tipo === 'gasto' ? a.desc : 'Compra con Nu'),
    fecha: fechaLocal(x.creado), origen: 'aviso', aviso: x.n, creado: x.creado };
  if (a.retiro && tipo === 'gasto') { m.retiro = true; m.cat = 'efectivo'; }
  db.movimientos.push(m);
  db.avisosDudosos.splice(k, 1);
  guardar(); render();
  toast(tipo === 'ingreso' ? `Anoté ${f(m.monto)} como ingreso` : `Anoté ${f(m.monto)} en ${nombreCat(m.cat)}`);
}

function tarjetaEfectivo() {
  const b = bolsillo();
  const r = resumen(ui.mes);
  const hay = db.movimientos.some(m => m.retiro || m.efectivo);
  return `<section class="card efectivo" aria-label="Efectivo">
    <h2>Efectivo</h2>
    ${hay
      ? `<p class="small">Te deberían quedar <b>${f(b)}</b> en el bolsillo.${r.sinContar > 0 ? ` De lo que sacaste este mes, <b>${f(r.sinContar)}</b> no sé en qué se fue.` : ''}</p>`
      : `<p class="small muted">Cuando saques efectivo (o te lo pasen a tu Nequi para sacarlo), cuéntame aquí en qué se fue. Así cuenta en comida, transporte y tus topes.</p>`}
    <form class="rapido-fila" data-form="efectivo" autocomplete="off">
      <input id="fraseEf" name="frase" enterkeyhint="send" placeholder="Ej.: 3.500 de bus, 10 mil en comida" aria-label="¿En qué se fue el efectivo?">
      ${Reconocer || NATIVO ? `<button type="button" class="mic" data-acc="dictar" data-modo="efectivo" aria-label="Decirlo con la voz"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>` : ''}
      <button type="submit" class="btn primario">Anotar</button>
    </form>
    <p class="small muted" style="margin:8px 0 0">Puedes decir varias cosas juntas y lo que te queda: «saqué 20 mil, 3.500 de ida, 16 mil en fresas con crema y me quedan mil».</p>
    ${tarjetaUltimo('efectivo')}
  </section>`;
}

function vImportar() {
  if (ui.preview) return vPreview();
  return `<section class="card">
      <h2>Sube tu extracto de Nu</h2>
      <p class="small">Descarga el extracto del mes en PDF desde la app de Nu y súbelo aquí. Lo leo en este celular: el archivo no se envía a ningún lado.</p>
      <label class="subir">
        <input type="file" id="archivo">
        <strong>Elegir extracto</strong>
        <span class="small muted">PDF del extracto, o tu archivo de copia</span>
      </label>
    </section>
    <section class="card">
      <details>
        <summary>O pega el texto de los movimientos</summary>
        <p class="small muted">Una línea por movimiento, con fecha, descripción y valor. Ejemplo: 14/11/2026 RAPPI COLOMBIA $32.500</p>
        <textarea id="pegado" placeholder="Pega aquí"></textarea>
        <div class="acciones"><button type="button" class="btn primario" data-acc="leer-pegado">Leer</button></div>
      </details>
    </section>
    <p class="small muted" style="margin:0 4px">Después de leerlo te muestro cada movimiento con su categoría para que la revises antes de guardar. Lo que ya tenías guardado no se duplica.</p>`;
}

function opcionesCat(sel) {
  return db.categorias.map(c => `<option value="${esc(c.id)}" ${sel === c.id ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')
    + `<option value="ingreso" ${sel === 'ingreso' ? 'selected' : ''}>Es un ingreso</option>`;
}

function vPreview() {
  const P = ui.preview;
  const sel = P.filter(x => x.incluir);
  const g = sel.filter(x => x.tipo === 'gasto');
  let html = `<section class="card"><h2>Revisa antes de guardar</h2>
    <p class="small">Encontré ${P.length} ${P.length === 1 ? 'movimiento' : 'movimientos'}. Desmarca los que no quieras guardar y corrige la categoría si está mal: la próxima vez la recordaré.</p>
    <div>`;
  P.forEach((x, i) => {
    html += `<div class="imp ${x.incluir ? '' : 'off'}">
      <input type="checkbox" data-imp="${i}" ${x.incluir ? 'checked' : ''} aria-label="Guardar ${esc(x.desc)}">
      <div><div class="desc">${esc(x.desc)}</div><div class="meta">${esc(fechaCorta(x.fecha))}${x.nota ? ` · ${esc(x.nota)}` : ''}</div></div>
      <div class="monto">${x.tipo === 'ingreso' ? '+' : ''}${f(x.monto)}</div>
      <select data-impcat="${i}" aria-label="Categoría de ${esc(x.desc)}">${opcionesCat(x.tipo === 'ingreso' ? 'ingreso' : x.cat)}</select>
    </div>`;
  });
  html += `</div></section>
    <div class="barra-fija">
      <div class="resumen"><b>${sel.length}</b> para guardar<br><span class="muted">${f(sum(g))} en gastos</span></div>
      <button type="button" class="btn" data-acc="cancelar-imp">Cancelar</button>
      <button type="button" class="btn primario" data-acc="guardar-imp" ${sel.length ? '' : 'disabled'}>Guardar</button>
    </div>`;
  return html;
}

function vConsejos() {
  let html = avisoEjemplo() + mesNav();
  const L = consejos(ui.mes);
  if (!L.length) return html + `<div class="card vacio"><p>Cuando tengas gastos en ${esc(nombreMes(ui.mes))} te digo en qué se te está yendo la plata.</p></div>`;
  for (const c of L) {
    html += `<article class="card consejo"><span><span class="chip ${c.nivel}">${NIVELES[c.nivel]}</span></span><h3>${esc(c.titulo)}</h3><p>${esc(c.texto)}</p></article>`;
  }
  html += `<section class="card">
    <h2>Pide un consejo más a fondo</h2>
    <p class="small">Copia un resumen de este mes (solo totales por categoría y comercio, sin números de cuenta) y pégaselo a Claude para que te arme un plan.</p>
    <button type="button" class="btn bloque" data-acc="copiar-resumen">Copiar resumen</button>
  </section>`;
  return html;
}

function vAjustes() {
  const a = db.ajustes;
  let html = `<section class="card">
    <h2>Tu plata</h2>
    <label class="campo"><span>Cuánto ganas al mes</span>
      <input id="aj-ingreso" inputmode="numeric" class="monto-input" value="${a.ingresoMensual ? fmtN.format(a.ingresoMensual) : ''}" placeholder="0">
      <div class="ayuda">Este es tu sueldo. La plata que te llegue aparte (regalos, plata de tu familia) se guarda, pero no cuenta como ingreso.</div>
    </label>
    <label class="campo"><span>Cuánto quieres ahorrar (porcentaje del ingreso)</span>
      <input id="aj-meta" type="number" min="0" max="80" step="1" value="${a.metaAhorro}">
      <div class="ayuda">${a.ingresoMensual ? `Son ${f(a.ingresoMensual * a.metaAhorro / 100)} al mes. ` : ''}Empieza con 10 % y súbelo cuando puedas.</div>
    </label>
  </section>
  <section class="card">
    <h2>Topes por categoría</h2>
    <p class="small muted">Cuánto te permites gastar al mes en cada cosa. Déjalo en 0 si no quieres tope. «Gusto» o «necesidad» se usa para los consejos.</p>
    <table class="tabla-cats"><tbody>
      ${db.categorias.map(c => `<tr>
        <td>${esc(c.nombre)}</td>
        <td class="col-pres"><input data-pres="${esc(c.id)}" inputmode="numeric" value="${c.presupuesto ? fmtN.format(c.presupuesto) : ''}" placeholder="0" aria-label="Tope para ${esc(c.nombre)}"></td>
        <td class="col-tipo"><select data-tipo="${esc(c.id)}" aria-label="Tipo de ${esc(c.nombre)}">
          <option value="necesidad" ${c.tipo === 'necesidad' ? 'selected' : ''}>Necesidad</option>
          <option value="gusto" ${c.tipo === 'gusto' ? 'selected' : ''}>Gusto</option>
        </select></td>
      </tr>`).join('')}
    </tbody></table>
    ${sugerenciaTopes()}
  </section>`;

  html += `<section class="card"><h2>Categorías que recuerdo</h2>`;
  if (db.reglas.length) {
    html += db.reglas.map((r, i) => `<div class="regla"><span>«${esc(r.patron)}» → ${esc(r.cat === 'ignorar' ? 'No guardar' : nombreCat(r.cat))}</span><button type="button" data-acc="borrar-regla" data-i="${i}">Quitar</button></div>`).join('');
  } else {
    html += `<p class="small muted">Cuando corrijas la categoría de un comercio o desmarques algo al importar, lo recuerdo aquí para la próxima.</p>`;
  }
  html += `</section>`;

  html += tarjetaLector() + tarjetaNube() + tarjetaCajitaAjustes();

  html += `<section class="card">
    <h2>Tus datos</h2>
    <p class="small">${nubeCfg() ? 'Tus datos están en este celular y en tu GitHub. Igual puedes hacer una copia en archivo cuando quieras.' : 'Todo se guarda solo en este celular. Si borras los datos del navegador o desinstalas la app, se pierde. Haz una copia de vez en cuando y guárdala en tu Drive o mándatela por WhatsApp.'}</p>
    <div class="acciones" style="justify-content:flex-start">
      <button type="button" class="btn" data-acc="exportar">Hacer copia</button>
      <label class="btn">Restaurar copia<input type="file" id="restaurar" hidden></label>
    </div>
    <div class="acciones" style="justify-content:flex-start;margin-top:14px">
      <button type="button" class="btn peligro" data-acc="borrar-todo">Borrar todo</button>
    </div>
  </section>`;
  return html;
}

function sugerenciaTopes() {
  const ing = Number(db.ajustes.ingresoMensual) || 0;
  if (!ing) return '';
  return `<div class="acciones"><button type="button" class="btn" data-acc="sugerir-topes">Sugerirme topes según lo que gano</button></div>`;
}

/* ---------------- Anotar con una frase ---------------- */

const NUMEROS = {
  un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50,
  sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, doscientas: 200,
  trescientos: 300, trescientas: 300, cuatrocientos: 400, cuatrocientas: 400, quinientos: 500, quinientas: 500,
  seiscientos: 600, seiscientas: 600, setecientos: 700, setecientas: 700, ochocientos: 800, ochocientas: 800,
  novecientos: 900, novecientas: 900,
};
const MIL = new Set(['mil', 'luca', 'lucas', 'k']);
const MILLON = new Set(['millon', 'millones', 'palo', 'palos']);
const DOLAR = new Set(['dolar', 'dolares', 'dolaritos', 'usd', 'dls']);

// Dólares: se anotan en pesos con la TRM del día (datos.gov.co) y se guarda también el valor en dólares.
// La tasa vive aparte de tus datos para no subir una copia nueva cada vez que cambia.
const KEY_DOLAR = 'misFinanzas.dolar';
function tasaDolar() {
  try { const d = JSON.parse(localStorage.getItem(KEY_DOLAR)); return d && d.tasa > 0 ? d : null; } catch { return null; }
}
// Primero el dólar de mercado, que se mueve durante el día (Coinbase); si no responde, la TRM oficial del día.
// Es un estimado: cuando llega el cobro real de Nu (aviso o extracto), reemplaza al estimado.
async function actualizarDolar(forzar) {
  const d = tasaDolar();
  if (d && !forzar && Date.now() - d.ms < 3600 * 1000) return d;
  const fuentes = [
    async () => { const r = await fetch('https://api.coinbase.com/v2/exchange-rates?currency=USD'); const j = await r.json(); return Number(j.data.rates.COP); },
    async () => { const r = await fetch('https://www.datos.gov.co/resource/32sa-8pi3.json?$limit=1&$order=vigenciadesde%20DESC'); const j = await r.json(); return Number(j[0].valor); },
    async () => { const r = await fetch('https://open.er-api.com/v6/latest/USD'); const j = await r.json(); return Number(j.rates.COP); },
  ];
  for (const fuente of fuentes) {
    try {
      const tasa = await fuente();
      if (tasa > 1000 && tasa < 20000) { const n = { tasa, ms: Date.now() }; localStorage.setItem(KEY_DOLAR, JSON.stringify(n)); return n; }
    } catch { /* sin conexión o la fuente cambió: prueba la otra */ }
  }
  return d;
}
function parDolar(monto, fecha, excluir) {
  const dia = x => new Date(x + 'T12:00').getTime() / 864e5;
  let mejor = null;
  for (const m of db.movimientos) {
    if (!m.usd || m.cobroReal || m.tipo !== 'gasto' || (excluir && excluir.has(m.id))) continue;
    if (Math.abs(dia(m.fecha) - dia(fecha)) > 3) continue;
    const dif = Math.abs(m.monto - monto) / m.monto;
    // Hasta 25 %: el banco usa su tasa y a veces suma IVA o comisión a compras en el exterior.
    if (dif <= 0.25 && (!mejor || dif < mejor.dif)) mejor = { m, dif };
  }
  return mejor && mejor.m;
}
function ajustarCobro(m, monto) {
  m.monto = monto; m.tasa = Math.round(monto / m.usd * 100) / 100; m.cobroReal = true;
}
function usdTxt(n) { return 'US$' + Number(n).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
// "16.66", "16,66", "1,234.56" o "1.234,56" -> número en dólares (con centavos).
function valorDolar(s) {
  s = String(s).replace(/[^\d.,]/g, '');
  const ult = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  if (ult < 0) return Number(s);
  const dec = s.length - ult - 1;
  if (dec === 3 && !(s.includes('.') && s.includes(','))) return Number(s.replace(/[.,]/g, ''));
  return Number(s.slice(0, ult).replace(/[.,]/g, '') + '.' + s.slice(ult + 1));
}
const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const RELLENO_FRASE = new Set(['efectivo', 'cash', 'bolsillo', 'cartera', 'billetera', 'ya', 'bueno', 'pues', 'listo', 'iban', 'hoy', 'otro', 'otra', 'otros', 'otras', 'ayer', 'antier', 'anteayer', 'gaste', 'pague', 'compre', 'me', 'se', 'fueron', 'fue', 'en', 'de', 'del', 'por', 'con', 'mi', 'plata', 'dinero', 'pesos', 'peso', 'un', 'una', 'unos', 'unas', 'el', 'la', 'los', 'las', 'y', 'para', 'que', 'lo', 'le', 'eso', 'esto', 'anote', 'anota', 'gasto', 'como', 'mas', 'o', 'menos', 'a', 'al', 'pagaron', 'llego', 'llegaron', 'recibi', 'consignaron', 'giraron', 'dieron', 'gane', 'cobre', 'pase', 'envie', 'mande']);
const RE_FRASE_INGRESO = /\b(me pagaron|me llego|me llegaron|recibi|me consignaron|me giraron|me dieron|gane|cobre|ingreso)\b/;
const RE_FRASE_AJENA = /\b(plata|dinero) de (mi |mis )?(papa|mama|papas|familia)\b|\bcon lo que me dio (mi )?(papa|mama)\b/;

function fechaMenos(dias) { const d = new Date(); d.setDate(d.getDate() - dias); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

function entenderFrase(texto) {
  const n = norm(texto).replace(/(\d)\s*k\b/g, '$1 k').replace(/\$/g, '');
  // Conserva puntos de miles ("26.000") antes de que norm los quite.
  const crudo = texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\bu\.?s\.?\s?\$\s?/g, ' usd ').replace(/\busd(?=\d)/g, 'usd ').replace(/(\d)(usd|dolares|dolar)\b/g, '$1 $2')
    .replace(/\$/g, '').replace(/(\d)\s*k\b/g, '$1 k');
  const toks = crudo.replace(/[^a-z0-9.,&+ ]+/g, ' ').split(/\s+/).filter(Boolean).map(t => t.replace(/^[.,]+|[.,]+$/g, ''));
  const usados = new Set();

  // Palabras de números a cifras: "treinta y cinco" -> 35
  const vals = toks.map(t => (t in NUMEROS ? NUMEROS[t] : null));
  const nums = toks.map(t => (/^\d+(?:[.,]\d+)*$/.test(t) ? t : null));
  for (let i = 0; i < toks.length; i++) {
    if (vals[i] === null) continue;
    let suma = vals[i], j = i + 1;
    while (j < toks.length && (vals[j] !== null || (toks[j] === 'y' && vals[j + 1] !== null && vals[j + 1] < 10))) { if (vals[j] !== null) suma += vals[j]; j++; }
    nums[i] = String(suma);
    for (let k = i + 1; k < j; k++) { nums[k] = null; vals[k] = null; toks[k] = ''; usados.add(k); }
    i = j - 1;
  }
  // Quita las palabras ya unidas ("y cinco") para que "mil" quede justo después de la cifra.
  for (let i = toks.length - 1; i >= 0; i--) if (toks[i] === '') { toks.splice(i, 1); nums.splice(i, 1); }
  usados.clear();
  const valorNum = t => {
    if (/^\d{1,3}(\.\d{3})+$/.test(t) || /^\d{1,3}(,\d{3})+$/.test(t)) return Number(t.replace(/[.,]/g, ''));
    return Number(t.replace(',', '.'));
  };

  // Fecha
  let fecha = hoy();
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t === 'ayer') { fecha = fechaMenos(1); usados.add(i); }
    else if (t === 'antier' || t === 'anteayer') { fecha = fechaMenos(2); usados.add(i); }
    else if (DIAS.includes(t) && /^(el|este|el pasado)$/.test(toks[i - 1] || '')) {
      const atras = (new Date().getDay() - DIAS.indexOf(t) + 7) % 7;
      fecha = fechaMenos(atras); usados.add(i); usados.add(i - 1);
    } else if (t === 'el' && nums[i + 1] && Number(nums[i + 1]) >= 1 && Number(nums[i + 1]) <= 31 && !MIL.has(toks[i + 2]) && !MILLON.has(toks[i + 2])) {
      const d = Number(nums[i + 1]);
      let ym = mesDe(hoy());
      const mesTok = toks[i + 2] === 'de' ? toks[i + 3] : '';
      const mesN = mesTok ? MESES[mesTok.slice(0, 3)] : 0;
      if (mesN) { ym = `${ym.slice(0, 4)}-${String(mesN).padStart(2, '0')}`; usados.add(i + 2); usados.add(i + 3); }
      let f = `${ym}-${String(d).padStart(2, '0')}`;
      if (f > hoy()) f = `${mesMover(ym, mesN ? -12 : -1)}-${String(d).padStart(2, '0')}`;
      fecha = f; usados.add(i); usados.add(i + 1); nums[i + 1] = null;
    }
  }

  // Tasa dicha en la frase ("16 dólares a 3.650"): se aparta para que no se confunda con el valor.
  let tasaFrase = null;
  if (toks.some(t => DOLAR.has(t))) {
    for (let i = 0; i < toks.length - 1; i++) {
      if (!/^(a|tasa|cambio)$/.test(toks[i]) || !nums[i + 1] || usados.has(i + 1)) continue;
      const v = valorNum(nums[i + 1]);
      if (v >= 1000 && v <= 20000) { tasaFrase = v; usados.add(i); usados.add(i + 1); if (/^(el|al|por)$/.test(toks[i + 2] || '') && DOLAR.has(toks[i + 3] || '')) { usados.add(i + 2); } break; }
    }
  }

  // Valor: el grupo de cifras más grande ("2 perros por 26 mil" -> 26.000)
  let mejor = null;
  for (let i = 0; i < toks.length; i++) {
    if (!nums[i] || usados.has(i)) continue;
    let total = 0, j = i, grupo = [];
    while (j < toks.length && nums[j] && !usados.has(j)) {
      let v = valorNum(nums[j]); grupo.push(j);
      if (MILLON.has(toks[j + 1])) { v *= 1e6; grupo.push(j + 1); j += 2; }
      // "48.275 mil" ya viene en pesos: el "mil" sobra y no se vuelve a multiplicar.
      else if (MIL.has(toks[j + 1])) { if (!/^\d{1,3}([.,]\d{3})+$/.test(nums[j])) v *= 1000; grupo.push(j + 1); j += 2; }
      else j += 1;
      total += v;
      if (toks[j] === 'y' && nums[j + 1]) { grupo.push(j); j++; }
    }
    if (!mejor || total > mejor.total) mejor = { total, grupo };
    i = j - 1;
  }
  // En dólares: "16.66 dólares", "USD 16,66", "US$16.66". El valor se pasa a pesos con la TRM.
  let usd = null, tasa = null;
  const iDolar = toks.findIndex(t => DOLAR.has(t));
  if (iDolar >= 0 && mejor) {
    usd = Math.round(mejor.grupo.filter(i => nums[i]).reduce((s, i) => s + valorDolar(nums[i]) * (MIL.has(toks[i + 1]) ? 1000 : 1), 0) * 100) / 100;
    const d = tasaFrase ? { tasa: tasaFrase } : tasaDolar();
    if (!d) return { error: 'Para anotar dólares necesito la tasa del día y no tengo internet. Conéctate e inténtalo otra vez, o di la tasa: «16 dólares a 3.600».', sinTasa: true };
    tasa = d.tasa;
    mejor.total = usd * tasa;
    toks.forEach((t, i) => { if (DOLAR.has(t)) usados.add(i); });
  }
  if (!mejor || mejor.total < 50) return { error: 'No entendí el valor. Escribe algo como «26 mil en perros» o «16.66 dólares en Minecraft».' };
  mejor.grupo.forEach(i => usados.add(i));

  const tipo = RE_FRASE_INGRESO.test(n) ? 'ingreso' : 'gasto';
  const ajena = RE_FRASE_AJENA.test(n);
  let resto = toks.filter((t, i) => t && !usados.has(i));
  while (resto.length && RELLENO_FRASE.has(resto[0])) resto.shift();
  while (resto.length && RELLENO_FRASE.has(resto[resto.length - 1])) resto.pop();
  let desc = resto.join(' ').replace(/\b(con|de) (mi |mis )?(plata|dinero)\b.*$/, '').replace(/\b(me pagaron|me llego|me llegaron|recibi|me consignaron|me giraron|me dieron)\b/g, '').trim();
  const cat = tipo === 'gasto' ? categorizar(desc || n) : 'ingreso';
  if (!desc) desc = tipo === 'gasto' ? nombreCat(cat) : 'Ingreso';
  else {
    // Devuelve las tildes y la ñ que se quitaron para entender la frase ("pina" -> "piña").
    const original = {};
    for (const w of texto.split(/[^A-Za-z0-9\u00c0-\u00ff]+/)) if (w) original[w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')] = w === w.toUpperCase() && w.length > 3 ? w.toLowerCase() : w;
    desc = desc.split(' ').map(w => original[w] || w).join(' ');
  }
  desc = desc.charAt(0).toUpperCase() + desc.slice(1);
  return { tipo, monto: Math.round(mejor.total), fecha, desc: desc.slice(0, 80), cat, ajena, usd, tasa, tasaPropia: !!tasaFrase };
}

const RE_EFECTIVO = /\b(?:en|de|del|con)\s+efectivo\b|\bcash\b|\b(?:del|de mi|mi)\s+bolsillo\b|\bde\s+(?:la|mi)\s+(?:cartera|billetera)\b|\bde\s+lo\s+que\s+saque\b/;
const RE_RETIRO = /\b(saque|retire)\b/;
const RE_BOLSILLO = /\b(bolsillo|cartera|billetera|sueltos?|en la mano|en efectivo)\b/;
const RE_QUEDA = /\b(me\s+queda(?:n|ron)?|me\s+quedo|tengo|me\s+sobra(?:n|ron)?|quedan|quedaron)\b/;

// «en Nu tengo 389.082» o «me quedan 389.082 en Nu» -> 389082. Si no habla del saldo de Nu, null.
function saldoNuDicho(texto) {
  const n = norm(texto);
  if (!/\bnu\b/.test(n) || !(RE_QUEDA.test(n) || /\bsaldo\b/.test(n)) || /\bcajitas?\b/.test(n)) return null;
  // «Pagué 12 mil con Nu y no me queda nada en efectivo» es un gasto, no el saldo.
  if (/\b(gaste|pague|compre|envie|mande|transferi|me cobraron)\b/.test(n)) return null;
  // «En Nu tengo 0», «no tengo nada en Nu»: la cuenta quedó en cero (p. ej. porque todo está en la cajita).
  // Solo si no hay ninguna cifra, no habla de efectivo y no es un gasto («pagué 12 mil con Nu, no me queda nada…»).
  if (esCero(texto) && !RE_BOLSILLO.test(n) && !/\b(efectivo|gaste|pague|compre|envie|mande|saque)\b/.test(n)) return 0;
  const r = entenderFrase(sinCentavos(texto));
  return r.error ? null : r.monto;
}

// Parte «3.500 de ida, 10 mil en comida y 3.500 de vuelta» en un gasto por cosa.
// Lo que no tiene valor se pega a su vecino («fresas con crema y salchipapa por 20 mil» es uno solo).
function partirFrase(texto) {
  let t = ` ${texto} `
    .replace(/\bde\s+la\s+vez\s+que\s+saqu[eé]\s+(?:los\s+|las\s+)?[\d.,]+\s*(?:mil|lucas|k)?/gi, ' ')
    .replace(/\b(?:de|con)\s+(?:los|las|lo)\s+[\d.,]+\s*(?:mil|lucas|k)?(?:\s+(?:que\s+)?(?:saqu[eé]|retir[eé]|me\s+dieron|ten[ií]a)\b|(?=\s*,?\s*(?:se\s+me\s+fue|se\s+fue|me\s+gast|gast[eé])))/gi, ' ')
    .replace(/\b(?:o\s+sea|osea|en\s+total)\b[^.;]*?(?=[.;]|\b(?:y\s+)?(?:me\s+qued|tengo|qued)|$)/gi, ' ');
  const sep = /(\s*;\s*|\s*,(?!\d)\s*|(?<!\d)\s*,\s*|\.\s+(?=\D)|\s+y\s+luego\s+|\s+luego\s+|\s+despu[eé]s\s+|\s+y\s+)/i;
  const trozos = t.split(sep);
  let piezas = [], seps = [];
  for (let i = 0; i < trozos.length; i += 2) { piezas.push(trozos[i].trim()); if (i + 1 < trozos.length) seps.push(trozos[i + 1]); }
  // Quita trozos vacíos con su separador.
  for (let i = piezas.length - 1; i >= 0; i--) if (!piezas[i]) { piezas.splice(i, 1); seps.splice(Math.max(0, i - 1), 1); }
  const esBolsillo = x => RE_QUEDA.test(norm(x)) && (RE_BOLSILLO.test(norm(x)) || ui.modoEfectivo);
  const sirve = x => esBolsillo(x) || !entenderFrase(x).error || saldoNuDicho(x) !== null || (fraseCajita(x) && !fraseCajita(x).error);
  for (let vuelta = 0; vuelta < 40 && piezas.length > 1; vuelta++) {
    const i = piezas.findIndex(x => !sirve(x));
    if (i < 0) break;
    const j = i + 1 < piezas.length && !/^\s*[\d$]/.test(piezas[i + 1]) ? i + 1 : i > 0 ? i - 1 : i + 1;
    const a = Math.min(i, j);
    piezas.splice(a, 2, piezas[a] + seps[a] + piezas[a + 1]);
    seps.splice(a, 1);
  }
  return piezas;
}

function valorBolsillo(x) {
  if (/\b(nada|cero|ni un peso|ni cinco)\b/.test(norm(x))) return 0;
  // «me quedan mil» (sin cifra delante) son 1.000.
  if (!/\d/.test(x) && /\bmil\b/.test(norm(x)) && !Object.keys(NUMEROS).some(w => w !== 'mil' && new RegExp(`\b${w}\b`).test(norm(x)))) return 1000;
  const r = entenderFrase(x);
  if (!r.error) return r.monto;
  const d = norm(x).match(/\b(\d+)\b/);
  return d ? Number(d[1]) : null;
}

async function anotarFrase(texto, op = {}) {
  texto = String(texto || '').trim();
  if (!texto) return;
  const donde = op.donde || 'inicio';
  const fallo = error => { ui.ultimo = { error, texto, donde }; render(); };

  const saldo = saldoNuDicho(texto);
  if (saldo !== null) { cuadrarNu(saldo, donde); return; }

  ui.modoEfectivo = !!op.efectivo;
  const piezas = partirFrase(texto);
  const marcaEfectivo = op.efectivo || RE_EFECTIVO.test(norm(texto));
  const items = [], cajitas = [], noEntendi = [];
  let contado = null, saldoDicho = null;
  const hayCajita = piezas.some(x => { const c = fraseCajita(x); return c && !c.error; });
  for (const x of piezas) {
    const nx = norm(x);
    // «en Nu tengo 150 mil y en la cajita 2 millones»: cada pedazo con lo suyo.
    if (piezas.length > 1) { const sn = saldoNuDicho(x); if (sn !== null) { saldoDicho = sn; continue; } }
    const cj = fraseCajita(x);
    if (cj) { if (cj.error) { if (piezas.length === 1) return fallo(cj.error); noEntendi.push(x); continue; } cajitas.push(cj); continue; }
    // «…y de mi mamá son 500 mil» junto a la cajita es una aclaración, no un gasto.
    if (hayCajita && /\b(mama|papa|papas|madre|padre)\b/.test(nx) && !/\b(gaste|pague|compre|envie|mande|le di|le pase)\b/.test(nx)) { noEntendi.push(x); continue; }
    if (/^(una?|en)\s+(moneda|billete)s?\b/.test(nx)) continue; // «una moneda de 1.000» describe lo que te queda, no es un gasto
    if (RE_QUEDA.test(nx) && (RE_BOLSILLO.test(nx) || op.efectivo)) { const v = valorBolsillo(x); if (v !== null) { contado = v; continue; } }
    let r = entenderFrase(x);
    if (r.usd && !r.tasaPropia) { await actualizarDolar(); r = entenderFrase(x); }
    if (r.sinTasa && await actualizarDolar(true)) r = entenderFrase(x);
    if (r.error) { if (piezas.length === 1) return fallo(r.error); noEntendi.push(x); continue; }
    if (r.ajena) { if (piezas.length === 1) return fallo(`No lo anoto: ${f(r.monto)} con plata de tu familia no sale de tu sueldo.`); continue; }
    const retiro = r.tipo === 'gasto' && RE_RETIRO.test(nx) && !/\bque\s+(saque|retire)\b/.test(nx);
    items.push({ r, retiro, conNu: /\b(?:con|por|desde)\s+(?:mi\s+)?nu\b|\bcon\s+(?:la\s+)?tarjeta\b/.test(nx) });
  }
  const notaNoEntendi = noEntendi.length ? `No entendí «${noEntendi.join('», «')}»: escríbelo aparte.` : '';
  if (!items.length && contado === null && (cajitas.length || saldoDicho !== null)) {
    const rc = aplicarCajita(cajitas);
    if (rc.error && !rc.avisos.length && saldoDicho === null) return fallo(rc.error);
    const avisoNu = saldoDicho !== null ? cuadrarNuTexto(saldoDicho) : '';
    guardar();
    ui.ultimo = { aviso: [...rc.avisos, rc.error || '', avisoNu, notaNoEntendi].filter(Boolean).join(' '), donde, cajitaIds: rc.ids };
    if (donde === 'inicio' && ui.vista !== 'inicio') location.hash = '#inicio';
    render();
    return;
  }
  if (!items.length && contado === null) return fallo('No entendí el valor. Escribe algo como «26 mil en perros».');
  // Un valor raro (más del doble de lo que ganas, o más de 2 millones) se confirma antes de guardarlo.
  const tope = Math.max(2000000, 2 * (Number(db.ajustes.ingresoMensual) || 0));
  const raro = items.find(x => x.r.monto > tope);
  if (raro && !confirm(`Entendí ${f(raro.r.monto)} en «${raro.r.desc}». ¿Es correcto?`)) {
    return fallo('No lo anoté. Escríbelo de nuevo, por ejemplo «48.275 en minecraft».');
  }

  // ¿En efectivo? Si lo dices («en efectivo», «del bolsillo»), si lo anotas en la sección Efectivo,
  // o si te alcanza el efectivo que tienes. Debajo sale un botón para cambiarlo.
  const nuevos = [];
  const retiros = items.filter(x => x.retiro);
  for (const { r } of retiros) {
    nuevos.push({ id: nuevoId(), tipo: 'gasto', monto: r.monto, cat: 'efectivo', desc: 'Sacaste efectivo', fecha: r.fecha, origen: 'frase', creado: Date.now(), retiro: true });
  }
  db.movimientos.push(...nuevos);
  const gastosEf = items.filter(x => !x.retiro && x.r.tipo === 'gasto');
  const totalEf = gastosEf.reduce((s, x) => s + x.r.monto, 0);
  const enEfectivo = marcaEfectivo || (totalEf > 0 && bolsillo() >= totalEf);
  for (const { r, retiro, conNu } of items) {
    if (retiro) continue;
    const m = { id: nuevoId(), tipo: r.tipo, monto: r.monto, cat: r.cat, desc: r.desc, fecha: r.fecha, origen: 'frase', creado: Date.now() };
    if (r.usd) { m.usd = r.usd; m.tasa = Math.round(r.tasa * 100) / 100; if (r.tasaPropia) m.cobroReal = true; }
    // «Pagué con Nu» no es efectivo, aunque la frase diga algo del efectivo o te alcance el que tienes.
    if (enEfectivo && !conNu && m.tipo === 'gasto' && !m.usd) m.efectivo = true;
    db.movimientos.push(m); nuevos.push(m);
  }
  // «Me quedan 3.000 en el bolsillo»: lo que falta se fue en algo que no recuerdas.
  let notaBolsillo = '';
  if (contado !== null) {
    const dif = bolsillo() - contado;
    if (dif > 0) {
      const m = { id: nuevoId(), tipo: 'gasto', monto: dif, cat: 'efectivo', desc: 'Efectivo que no sé en qué se fue', fecha: hoy(), origen: 'frase', creado: Date.now(), efectivo: true };
      db.movimientos.push(m); nuevos.push(m);
    } else if (dif < 0) {
      // Te quedó más de lo que calculaba: algo costó menos de lo anotado. Se corrige el bolsillo, no es un ingreso.
      const m = { id: nuevoId(), tipo: 'gasto', monto: dif, cat: 'efectivo', desc: 'Te quedó más efectivo del que calculaba', fecha: hoy(), origen: 'frase', creado: Date.now(), efectivo: true };
      db.movimientos.push(m); nuevos.push(m);
      notaBolsillo = `Tenías ${f(-dif)} más de lo que yo calculaba: ya lo corregí.`;
    }
    else notaBolsillo = 'Tu efectivo cuadra.';
  }
  let cajitaIds = [];
  if (cajitas.length) {
    const rc = aplicarCajita(cajitas);
    cajitaIds = rc.ids;
    notaBolsillo = [notaBolsillo, ...rc.avisos, rc.error || ''].filter(Boolean).join(' ');
  }
  // El saldo de Nu dicho en la misma frase se cuadra al final, con los gastos ya anotados.
  if (saldoDicho !== null) notaBolsillo = [notaBolsillo, cuadrarNuTexto(saldoDicho)].filter(Boolean).join(' ');
  if (notaNoEntendi) notaBolsillo = [notaBolsillo, notaNoEntendi].filter(Boolean).join(' ');
  guardar();
  if (nuevos.length) ui.mes = mesDe(nuevos[nuevos.length - 1].fecha);
  ui.ultimo = { ids: nuevos.map(m => m.id), donde, notaBolsillo, cajitaIds };
  if (donde === 'inicio' && ui.vista !== 'inicio') location.hash = '#inicio';
  render();
}

// Cuadra con el saldo que dice la app de Nu. Desde el último saldo que me dijiste llevo la cuenta de lo que entró,
// lo que salió y lo que pasaste a la cajita; si no cuadra, se explica la diferencia.
function cuadrarNu(saldo, donde = 'inicio') {
  const aviso = cuadrarNuTexto(saldo);
  guardar();
  ui.ultimo = { aviso, donde };
  render();
}

function cuadrarNuTexto(saldo) {
  const calc = saldoNuCalculado();
  let aviso;
  if (calc === null) aviso = `Listo: tu Cuenta Nu tiene ${f(saldo)}. Desde ahora llevo la cuenta y te aviso si algo no cuadra.`;
  else {
    const dif = calc - saldo;
    if (!dif) aviso = `Ya cuadra: la app y Nu dicen ${f(saldo)}.`;
    else if (dif < 0) aviso = `Listo, cuadra con Nu. Tenías ${f(-dif)} más de lo que yo calculaba: plata que te entró y no estaba anotada.`;
    else {
      const ym = mesDe(hoy());
      // Lo más probable con poca plata: una compra en dólares anotada con un estimado y cobrada con otra tasa.
      const est = db.movimientos
        .filter(m => mesDe(m.fecha) === ym && m.usd && !m.cobroReal && m.tipo === 'gasto' && dif <= m.monto * 0.1)
        .sort((a, b) => (b.creado || 0) - (a.creado || 0))[0];
      if (est) {
        ajustarCobro(est, est.monto + dif);
        aviso = `Listo, cuadra con Nu. La diferencia (${f(dif)}) era el cambio del dólar: ${est.desc} te costó ${f(est.monto)}.`;
      } else if (dif >= 20000 && confirm(`Según mis cuentas deberías tener ${f(calc)} en Nu y tienes ${f(saldo)}: faltan ${f(dif)}.\n\n¿Los pasaste a la cajita?\nAceptar: sí, a la cajita.\nCancelar: no, fueron gastos que no anoté.`)) {
        moverCajita(dif, 'mia', 'Pasaste a la cajita', hoy(), 'cuadre');
        aviso = `Listo: anoté ${f(dif)} que pasaste a la cajita. Ya cuadra con Nu.`;
      } else {
        const c = db.movimientos.find(m => m.origen === 'cuadre' && mesDe(m.fecha) === ym);
        if (c) { c.monto += dif; c.fecha = hoy(); c.creado = Date.now(); if (!c.monto) db.movimientos = db.movimientos.filter(m => m !== c); }
        else db.movimientos.push({ id: nuevoId(), tipo: 'gasto', monto: dif, cat: 'otros', desc: 'Diferencia con Nu', fecha: hoy(), origen: 'cuadre', creado: Date.now() });
        aviso = `Listo, cuadra con Nu. Había ${f(dif)} de gastos sin anotar: los puse en «Diferencia con Nu».`;
      }
    }
  }
  // Lo que se anotó en este cuadre ya está dentro del saldo nuevo.
  db.saldoNu = { monto: saldo, fecha: hoy(), creado: Date.now() + 1 };
  return aviso;
}

function tarjetaUltimo(donde = 'inicio') {
  const u = ui.ultimo;
  if (!u || (u.donde || 'inicio') !== donde) return '';
  if (u.error) return `<div class="nota ojo rapido-res">${esc(u.error)}</div>`;
  if (u.aviso) return `<div class="nota bien rapido-res"><span>${esc(u.aviso)}</span>${(u.cajitaIds || []).length ? '<span class="rapido-acc"><button type="button" class="btn" data-acc="deshacer">Deshacer</button></span>' : ''}</div>`;
  const ms = (u.ids || []).map(id => db.movimientos.find(x => x.id === id)).filter(Boolean);
  if (!ms.length && !u.notaBolsillo) return '';
  const deshaceCajita = !ms.length && (u.cajitaIds || []).length;
  const cuando = m => m.fecha === hoy() ? 'hoy' : m.fecha === fechaMenos(1) ? 'ayer' : fechaCorta(m.fecha);
  const linea = m => m.retiro ? `Sacaste <b>${f(m.monto)}</b> en efectivo · ${cuando(m)}`
    : `<b>${f(m.monto)}</b>${m.usd ? ` (${usdTxt(m.usd)} a ${f(m.tasa)})` : ''} ${m.tipo === 'ingreso' ? 'como ingreso' : `en <b>${esc(nombreCat(m.cat))}</b>`} · ${esc(m.desc)} · ${cuando(m)}`;
  const cambiables = ms.filter(m => m.tipo === 'gasto' && !m.retiro && !m.usd && m.cat !== 'efectivo');
  const efectivo = cambiables.length && cambiables.every(m => m.efectivo);
  const usaEfectivo = ms.some(m => m.efectivo || m.retiro);
  return `<div class="nota bien rapido-res">
    ${ms.length === 1 ? `<span>Anoté ${linea(ms[0])}${ms[0].efectivo ? ' · <b>en efectivo</b>' : ''}</span>`
      : ms.length ? `<span>Anoté ${ms.length} cosas${efectivo ? ' <b>en efectivo</b>' : ''}:</span><ul class="lista-anotado">${ms.map(m => `<li>${linea(m)}</li>`).join('')}</ul>` : ''}
    ${u.notaBolsillo ? `<span>${esc(u.notaBolsillo)}</span>` : ''}
    ${usaEfectivo ? `<span class="small">Te quedan <b>${f(bolsillo())}</b> en el bolsillo.</span>` : ''}
    ${deshaceCajita ? '<span class="rapido-acc"><button type="button" class="btn" data-acc="deshacer">Deshacer</button></span>' : ''}
    ${ms.length ? `<span class="rapido-acc">${ms.length === 1 ? `<button type="button" class="btn" data-acc="editar" data-id="${esc(ms[0].id)}">Cambiar</button>` : ''}${cambiables.length ? `<button type="button" class="btn" data-acc="alternar-efectivo">${efectivo ? 'Fue con Nu' : 'Fue en efectivo'}</button>` : ''}<button type="button" class="btn" data-acc="deshacer">Deshacer</button></span>` : ''}
  </div>`;
}

const Reconocer = window.SpeechRecognition || window.webkitSpeechRecognition;

function cajaRapida() {
  return `<form class="card rapido" data-form="rapido" autocomplete="off">
    <label for="frase" class="rapido-titulo">¿Qué gastaste?</label>
    <div class="rapido-fila">
      <input id="frase" name="frase" enterkeyhint="send" placeholder="Ej.: 26 mil en perros">
      ${Reconocer || NATIVO ? `<button type="button" class="mic" data-acc="dictar" aria-label="Decirlo con la voz"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>` : ''}
      <button type="submit" class="btn primario">Anotar</button>
    </div>
    ${bolsillo() > 0 ? `<p class="small muted" style="margin:8px 0 0">Tienes unos ${f(bolsillo())} en efectivo: si lo que anotas cabe ahí, lo descuento de ese efectivo.</p>` : ''}
    ${tarjetaUltimo('inicio')}
  </form>`;
}

function dictar(boton) {
  if (NATIVO) {
    ui.modoDictado = boton.dataset.modo || '';
    boton.classList.add('escuchando');
    try { NATIVO.dictar(); } catch { boton.classList.remove('escuchando'); }
    return;
  }
  const rec = new Reconocer();
  rec.lang = 'es-CO';
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  boton.classList.add('escuchando');
  boton.setAttribute('aria-label', 'Escuchando…');
  const modo = boton.dataset.modo;
  rec.onresult = e => { const t = e.results[0][0].transcript; anotarFrase(t, modo === 'efectivo' ? { efectivo: true, donde: 'efectivo' } : {}); };
  rec.onerror = e => { if (e.error !== 'aborted') toast('No te escuché. Intenta otra vez o usa el micrófono del teclado.'); };
  rec.onend = () => { boton.classList.remove('escuchando'); boton.setAttribute('aria-label', 'Decirlo con la voz'); };
  try { rec.start(); } catch { boton.classList.remove('escuchando'); }
}

/* ---------------- Movimiento: crear y editar ---------------- */

const modal = $('#modal');

function abrirMovimiento(id) {
  const m = id ? db.movimientos.find(x => x.id === id) : { tipo: 'gasto', monto: 0, fecha: hoy(), cat: '', desc: '' };
  if (!m) return;
  const k = id && m.desc ? clave(m.desc) : '';
  modal.innerHTML = `<form class="hoja" id="fMov" novalidate>
    <h2>${id ? 'Editar movimiento' : 'Nuevo movimiento'}</h2>
    <div class="seg" role="radiogroup" aria-label="Tipo">
      <label><input type="radio" name="tipo" value="gasto" ${m.tipo === 'gasto' ? 'checked' : ''}><span>Gasto</span></label>
      <label><input type="radio" name="tipo" value="ingreso" ${m.tipo === 'ingreso' ? 'checked' : ''}><span>Ingreso</span></label>
    </div>
    <label class="campo"><span>Valor</span>
      <input name="monto" class="monto-input" inputmode="numeric" autocomplete="off" value="${m.monto ? fmtN.format(m.monto) : ''}" placeholder="$ 0">
    </label>
    <fieldset class="campo" id="campoCat" ${m.tipo === 'ingreso' ? 'hidden' : ''}>
      <legend>Categoría</legend>
      <div class="chips">${db.categorias.map(c => `<label><input type="radio" name="cat" value="${esc(c.id)}" ${m.cat === c.id ? 'checked' : ''}><span>${esc(c.nombre)}</span></label>`).join('')}</div>
    </fieldset>
    <fieldset class="campo" id="campoPago" ${m.tipo === 'ingreso' ? 'hidden' : ''}>
      <legend>¿Cómo fue?</legend>
      <div class="seg" role="radiogroup" aria-label="Cómo lo pagaste">
        <label><input type="radio" name="pago" value="nu" ${!m.efectivo && !m.retiro ? 'checked' : ''}><span>Con Nu</span></label>
        <label><input type="radio" name="pago" value="efectivo" ${m.efectivo ? 'checked' : ''}><span>En efectivo</span></label>
        <label><input type="radio" name="pago" value="retiro" ${m.retiro ? 'checked' : ''}><span>Saqué efectivo</span></label>
      </div>
    </fieldset>
    <label class="campo" id="campoRecibido" ${m.retiro ? '' : 'hidden'}><span>¿Cuánto te dieron en la mano?</span>
      <input name="recibido" inputmode="numeric" autocomplete="off" value="${m.retiro ? fmtN.format(m.recibido ?? m.monto) : ''}" placeholder="Igual al valor">
      <small class="muted">Si alguien te cobró por darte el efectivo (le pasaste 11.000 y te dio 10.000), pon 10.000.</small>
    </label>
    <label class="check" id="campoAjeno" ${m.tipo === 'ingreso' ? '' : 'hidden'}><input type="checkbox" name="ajeno" ${m.ajeno ? 'checked' : ''}><span>Es plata de mi familia: no cuenta como ingreso</span></label>
    <label class="campo"><span>Descripción</span><input name="desc" value="${esc(m.desc)}" maxlength="80" placeholder="Ej.: almuerzo con los del trabajo"></label>
    <label class="campo"><span>Fecha</span><input type="date" name="fecha" value="${esc(m.fecha)}" max="${hoy()}"></label>
    ${k ? `<label class="check"><input type="checkbox" name="todos"><span>Poner esta categoría a todo lo de «${esc(k)}» y recordarla</span></label>` : ''}
    <div class="acciones">
      ${id ? '<button type="button" class="btn peligro" data-acc="borrar">Borrar</button>' : ''}
      <button type="button" class="btn" data-acc="cerrar">Cancelar</button>
      <button type="submit" class="btn primario">Guardar</button>
    </div>
  </form>`;
  const form = modal.querySelector('form');
  const monto = form.elements.monto;
  monto.addEventListener('input', () => {
    const d = monto.value.replace(/\D/g, '');
    monto.value = d ? fmtN.format(Number(d)) : '';
  });
  form.addEventListener('change', e => {
    if (e.target.name === 'tipo') {
      form.querySelector('#campoCat').hidden = e.target.value === 'ingreso';
      form.querySelector('#campoPago').hidden = e.target.value === 'ingreso';
      form.querySelector('#campoAjeno').hidden = e.target.value !== 'ingreso';
    }
    if (e.target.name === 'pago') {
      form.querySelector('#campoRecibido').hidden = e.target.value !== 'retiro';
      form.querySelector('#campoCat').hidden = e.target.value === 'retiro';
    }
  });
  form.addEventListener('click', e => {
    const acc = e.target.closest('[data-acc]')?.dataset.acc;
    if (acc === 'cerrar') modal.close();
    if (acc === 'borrar' && confirm('¿Borrar este movimiento?')) {
      db.movimientos = db.movimientos.filter(x => x.id !== id);
      guardar(); modal.close(); render(); toast('Movimiento borrado');
    }
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(form);
    const valor = Number(String(fd.get('monto')).replace(/\D/g, ''));
    if (!valor) { monto.focus(); toast('Escribe el valor'); return; }
    const tipo = fd.get('tipo');
    const desc = String(fd.get('desc') || '').trim();
    let c = tipo === 'gasto' ? (fd.get('cat') || categorizar(desc)) : 'ingreso';
    const fecha = fd.get('fecha') || hoy();
    const pago = tipo === 'gasto' ? fd.get('pago') : 'nu';
    if (pago === 'retiro') c = 'efectivo';
    else if (c === 'efectivo' && m.retiro) c = categorizar(desc);
    const recibido = Number(String(fd.get('recibido') || '').replace(/\D/g, '')) || valor;
    const marcarPago = x => {
      delete x.efectivo; delete x.retiro; delete x.recibido;
      if (pago === 'efectivo') x.efectivo = true;
      if (pago === 'retiro') { x.retiro = true; if (recibido < valor) x.recibido = recibido; }
    };
    if (id) {
      // Si era en dólares y corriges los pesos (p. ej. con lo que cobró el banco), la tasa queda la real.
      if (m.usd && valor !== m.monto) m.tasa = Math.round(valor / m.usd * 100) / 100;
      Object.assign(m, { tipo, monto: valor, cat: c, desc, fecha });
      marcarPago(m);
      if (tipo === 'ingreso' && fd.get('ajeno')) m.ajeno = true; else delete m.ajeno;
      if (fd.get('todos') && tipo === 'gasto' && pago !== 'retiro') aplicarATodos(k, c);
    } else {
      const nuevo = { id: nuevoId(), tipo, monto: valor, cat: c, desc, fecha, origen: 'manual', creado: Date.now() };
      marcarPago(nuevo);
      if (tipo === 'ingreso' && fd.get('ajeno')) nuevo.ajeno = true;
      db.movimientos.push(nuevo);
      ui.mes = mesDe(fecha);
    }
    guardar(); modal.close(); render();
    toast(id ? 'Cambios guardados' : 'Movimiento guardado');
  });
  modal.showModal();
  if (!id) setTimeout(() => monto.focus(), 50);
}

// Comercios o personas que desmarcaste al importar: la próxima vez vienen desmarcados.
function esIgnorada(desc) {
  const t = ` ${norm(desc)} `;
  const k = clave(desc);
  return db.reglas.some(r => r.cat === 'ignorar' && r.patron && (r.patron === k || t.includes(` ${norm(r.patron)} `)));
}

function recordar(patron, c) {
  if (!patron) return;
  const i = db.reglas.findIndex(r => r.patron === patron);
  if (i >= 0) db.reglas[i].cat = c; else db.reglas.push({ patron, cat: c });
}

function aplicarATodos(k, c) {
  recordar(k, c);
  for (const x of db.movimientos) if (x.tipo === 'gasto' && clave(x.desc) === k) x.cat = c;
}

/* ---------------- Datos de ejemplo ---------------- */

function cargarEjemplo() {
  let semilla = 7;
  const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const plantillas = [
    ['RAPPI COLOMBIA', 29000, 'domicilios', 8], ['UBER TRIP', 13000, 'transporte', 7], ['D1 LA MESA', 58000, 'mercado', 4],
    ['TIENDAS ARA', 36000, 'mercado', 3], ['NETFLIX.COM', 26900, 'suscripciones', 1], ['SPOTIFY', 16900, 'suscripciones', 1],
    ['BAR LA TERRAZA', 82000, 'salidas', 4], ['LICORERA EL PARCHE', 46000, 'salidas', 3], ['CINEMARK', 31000, 'salidas', 1],
    ['FRISBY', 35000, 'comida', 3], ['JUAN VALDEZ', 11500, 'comida', 6], ['OXXO', 8500, 'mercado', 7],
    ['CLARO MOVIL', 55000, 'servicios', 1], ['SHEIN', 118000, 'compras', 1], ['DROGUERIA CRUZ VERDE', 23000, 'salud', 1],
    ['TIENDA DON PEPE', 6000, 'otros', 6],
  ];
  const hoyP = partes(hoy());
  const movs = [];
  for (const delta of [-1, 0]) {
    const ym = mesMover(mesDe(hoy()), delta);
    const tope = delta === 0 ? hoyP.d : diasEnMes(ym);
    const escala = delta === 0 ? hoyP.d / diasEnMes(ym) : 1;
    for (const [desc, base, c, veces] of plantillas) {
      const n = Math.max(veces === 1 ? (delta === 0 && hoyP.d < 10 ? 0 : 1) : 0, Math.round(veces * escala * (delta === 0 ? 1.15 : 1)));
      for (let i = 0; i < n; i++) {
        const d = 1 + Math.floor(rnd() * tope);
        const monto = Math.round(base * (0.7 + rnd() * 0.6) / 100) * 100;
        movs.push({ id: nuevoId(), tipo: 'gasto', monto, cat: c, desc, fecha: `${ym}-${String(d).padStart(2, '0')}`, origen: 'ejemplo', creado: Date.now() });
      }
    }
  }
  db = dbVacia();
  db.ejemplo = true;
  db.ajustes.ingresoMensual = 1600000;
  db.categorias.find(c => c.id === 'salidas').presupuesto = 200000;
  db.categorias.find(c => c.id === 'domicilios').presupuesto = 120000;
  db.movimientos = movs;
  guardar();
}

/* ---------------- Copia en tu GitHub (depósito privado) ---------------- */
// La llave se guarda aparte de tus datos: nunca sale en una copia ni se sube a GitHub.

const KEY_NUBE = 'misFinanzas.sync';
const REPO_DATOS = 'mis-finanzas-datos';
const ARCHIVO_NUBE = 'datos.json';

function nubeCfg() { try { return JSON.parse(localStorage.getItem(KEY_NUBE)) || null; } catch { return null; } }
function nubeCambiar(cambios) {
  const c = nubeCfg();
  if (!c) return null; // si te desconectaste mientras subía, no se vuelve a conectar
  const n = { ...c, ...cambios };
  localStorage.setItem(KEY_NUBE, JSON.stringify(n));
  return n;
}

function gh(token, ruta, opciones = {}) {
  const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (opciones.body) headers['Content-Type'] = 'application/json';
  return fetch('https://api.github.com' + ruta, { ...opciones, headers, cache: 'no-store' });
}

function aBase64(txt) {
  const b = new TextEncoder().encode(txt);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
function deBase64(b64) {
  const s = atob(String(b64).replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(s, ch => ch.charCodeAt(0)));
}

async function errorNube(r) {
  let detalle = '';
  try { detalle = (await r.json()).message || ''; } catch { /* sin detalle */ }
  if (r.status === 401) return new Error('La llave no sirve: está mal copiada, la borraste o ya venció. Crea una nueva y vuelve a conectar.');
  if (r.status === 403 && /rate limit/i.test(detalle)) return new Error('GitHub pidió esperar un rato. Intenta en unos minutos.');
  if (r.status === 403) return new Error('La llave no tiene permiso de escribir. Al crearla, en «Repository permissions», pon «Contents» en «Read and write».');
  if (r.status === 404) return new Error(`La llave no tiene acceso al depósito ${REPO_DATOS}. Al crearla, en «Repository access», elige «Only select repositories» y marca ${REPO_DATOS}.`);
  return new Error(`GitHub respondió con un error (${r.status}). Intenta de nuevo más tarde.`);
}

function mensajeNube(e) {
  return e instanceof TypeError ? 'Sin conexión. Se sube sola cuando vuelvas a tener internet.' : (e && e.message) || 'Algo falló.';
}

function datosValidos(d) { return d && d.version === 1 && Array.isArray(d.movimientos); }

async function bajarNube(cfg) {
  const r = await gh(cfg.token, `/repos/${cfg.repo}/contents/${ARCHIVO_NUBE}`);
  if (r.status === 404) return { sha: null, datos: null };
  if (!r.ok) throw await errorNube(r);
  const j = await r.json();
  let contenido = j.content;
  if (!contenido && j.git_url) { // archivos de más de 1 MB
    const b = await fetch(j.git_url, { headers: { Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json' }, cache: 'no-store' });
    if (!b.ok) throw await errorNube(b);
    contenido = (await b.json()).content;
  }
  const datos = JSON.parse(deBase64(contenido));
  return { sha: j.sha, datos: datosValidos(datos) ? datos : null };
}

let subiendo = null, otraSubida = false, tSubida = null;

function programarSubida() {
  if (!nubeCfg()) return;
  clearTimeout(tSubida);
  tSubida = setTimeout(() => { tSubida = null; subirNube(); }, 1500);
}

async function subirNube() {
  if (!nubeCfg()) return;
  if (subiendo) { otraSubida = true; return subiendo; }
  subiendo = (async () => {
    try {
      for (let intento = 0; intento < 3; intento++) {
        const cfg = nubeCfg(); if (!cfg) return;
        const marca = db.actualizado || 0;
        const body = { message: 'Datos ' + new Date().toLocaleString('sv-SE').slice(0, 16), content: aBase64(JSON.stringify(db)) };
        if (cfg.sha) body.sha = cfg.sha;
        const r = await gh(cfg.token, `/repos/${cfg.repo}/contents/${ARCHIVO_NUBE}`, { method: 'PUT', body: JSON.stringify(body) });
        if (r.ok) {
          const j = await r.json();
          nubeCambiar({ sha: j.content.sha, subido: marca, ultima: Date.now(), error: '' });
          return;
        }
        if (r.status === 409 || r.status === 422) {
          // Alguien cambió la copia en GitHub: se queda la versión más nueva.
          const remoto = await bajarNube(cfg);
          nubeCambiar({ sha: remoto.sha });
          if (remoto.datos && (remoto.datos.actualizado || 0) > marca) { adoptar(remoto.datos); return; }
          continue;
        }
        throw await errorNube(r);
      }
      throw new Error('No pude guardar la copia en GitHub. Intenta de nuevo.');
    } catch (e) {
      nubeCambiar({ error: mensajeNube(e) });
    }
  })();
  try { await subiendo; } finally { subiendo = null; }
  if (ui.vista === 'ajustes' && !modal.open) render();
  if (otraSubida) { otraSubida = false; return subirNube(); }
}

function adoptar(datos) {
  if (!datosValidos(datos)) return;
  const antes = localStorage.getItem(KEY);
  if (antes) localStorage.setItem(KEY + '.antes', antes); // por si acaso, la versión anterior de este celular
  localStorage.setItem(KEY, JSON.stringify(datos));
  db = cargar(); reglasCache = null; ui.ultimo = null;
  nubeCambiar({ subido: db.actualizado || 0, ultima: Date.now(), error: '' });
  if (!modal.open) render();
  toast('Se cargaron cambios de tu GitHub');
}

let revisando = false, ultimaRevision = 0;

async function revisarNube(manual) {
  const cfg = nubeCfg();
  if (!cfg || revisando) return;
  if (!manual && Date.now() - ultimaRevision < 15000) return;
  revisando = true; ultimaRevision = Date.now();
  try {
    if (tSubida) { clearTimeout(tSubida); tSubida = null; }
    if (subiendo) await subiendo;
    const remoto = await bajarNube(cfg);
    if (!nubeCfg()) return;
    const local = db.actualizado || 0, nube = remoto.datos ? remoto.datos.actualizado || 0 : -1;
    if (nube > local) adoptar(remoto.datos);
    else if (nube < local) { nubeCambiar({ sha: remoto.sha }); await subirNube(); }
    else nubeCambiar({ sha: remoto.sha, ultima: Date.now(), error: '' });
    if (nubeCfg() && !nubeCfg().error) await leerBuzon();
    if (manual) toast(nubeCfg()?.error ? 'No se pudo sincronizar' : 'Todo al día');
  } catch (e) {
    nubeCambiar({ error: mensajeNube(e) });
    if (manual) alert(mensajeNube(e));
  } finally {
    revisando = false;
    if (ui.vista === 'ajustes' && !modal.open) render();
  }
}

async function conectarNube(token) {
  token = (token || '').trim();
  if (!token) { alert('Pega primero la llave de acceso que creaste en GitHub.'); return; }
  toast('Conectando…');
  try {
    const u = await gh(token, '/user');
    if (!u.ok) throw await errorNube(u);
    const login = (await u.json()).login;
    const rp = await gh(token, `/repos/${login}/${REPO_DATOS}`);
    if (!rp.ok) throw await errorNube(rp);
    const repo = (await rp.json()).full_name;
    const cfg = { token, repo, sha: null, subido: 0, ultima: 0, error: '' };
    const remoto = await bajarNube(cfg);
    localStorage.setItem(KEY_NUBE, JSON.stringify({ ...cfg, sha: remoto.sha }));
    if (remoto.datos && remoto.datos.movimientos.length) {
      const aqui = db.movimientos.length;
      const traer = !aqui || confirm(`En tu GitHub ya hay una copia con ${remoto.datos.movimientos.length} movimientos, y en este celular tienes ${aqui}.\n\nAceptar: traer la copia de GitHub a este celular.\nCancelar: subir lo de este celular a GitHub.`);
      if (traer) { avisarNativo(); adoptar(remoto.datos); return; }
    }
    avisarNativo();
    guardar(); // marca la hora y sube lo de este celular
    clearTimeout(tSubida); tSubida = null;
    await subirNube();
    const fin = nubeCfg();
    if (fin && fin.error) alert(fin.error);
    else toast('Listo: tus datos quedaron en tu GitHub');
  } catch (e) {
    alert(mensajeNube(e));
  }
  render();
}

function desconectarNube() {
  if (!confirm('Este celular deja de guardar la copia en GitHub. Tus datos siguen aquí y la copia que ya está en GitHub no se borra. ¿Seguir?')) return;
  clearTimeout(tSubida); tSubida = null;
  localStorage.removeItem(KEY_NUBE);
  avisarNativo();
  render(); toast('Desconectado');
}

function cuandoFue(ms) {
  if (!ms) return 'todavía no';
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return 'hace un momento';
  if (min < 60) return `hace ${min} min`;
  return new Date(ms).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

function tarjetaNube() {
  const cfg = nubeCfg();
  if (!cfg) return `<section class="card">
    <h2>Copia en tu GitHub</h2>
    <p class="small">Conecta tu GitHub y la app guarda sola una copia de tus datos en tu depósito privado <b>${REPO_DATOS}</b> cada vez que anotas algo. Así no se pierden si cambias de celular.</p>
    <form data-form="nube" class="rapido-fila" autocomplete="off">
      <input type="password" name="llave" placeholder="github_pat_…" aria-label="Llave de acceso de GitHub" autocomplete="off" autocapitalize="off" spellcheck="false">
      <button class="btn primario">Conectar</button>
    </form>
    <p class="small muted" style="margin-top:8px">Pega la llave solo aquí. Nunca la mandes por chat ni la compartas.</p>
  </section>`;
  return `<section class="card">
    <h2>Copia en tu GitHub</h2>
    <p class="small">Conectado a <b>${esc(cfg.repo)}</b>. Última copia: ${esc(cuandoFue(cfg.ultima))}.</p>
    ${cfg.error ? `<p class="nota alerta">${esc(cfg.error)}</p>` : ''}
    ${cfg.buzon === 'sin-permiso' ? `<p class="small muted">Para que tus compras de Nu se anoten solas, la llave necesita también el permiso «Issues: Read and write».</p>` : cfg.buzon === 'ok' ? `<p class="small muted">Los avisos de Nu se anotan solos.</p>` : ''}
    <div class="acciones" style="justify-content:flex-start">
      <button type="button" class="btn" data-acc="sincronizar">Sincronizar ahora</button>
      <button type="button" class="btn" data-acc="desconectar-nube">Desconectar</button>
    </div>
  </section>`;
}

/* ---------------- Avisos de Nu (buzón en GitHub) ---------------- */
// Una app del celular (MacroDroid) deja cada notificación de Nu como un «issue» titulado
// «Aviso Nu» en tu depósito privado. Aquí se leen, se anotan y se cierran.

const TITULO_AVISO = /^aviso nu/i;

// La app de Android pone al final la hora real de la notificación («capturado: 1797…»): si el aviso se subió tarde
// (sin internet), igual se anota el día en que pasó.
// Un aviso ya anotado (como movimiento o en la cajita) o que marcaste «No era nada».
function avisoVisto(n) {
  return db.movimientos.some(m => m.aviso === n) || (cajita()?.movs || []).some(m => m.aviso === n) || (db.avisosVistos || []).includes(n);
}

function cuerpoAviso(i) {
  const b = String(i.body || '');
  const m = b.match(/\n\s*capturado:\s*(\d{12,14})\s*$/);
  if (m) return { texto: b.slice(0, m.index).trim(), creado: Number(m[1]) };
  return { texto: b, creado: Date.parse(i.created_at) || Date.now() };
}

function diaNum(fecha) { const { y, m, d } = partes(fecha); return Date.UTC(y, m - 1, d) / 864e5; }
function fechaLocal(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Solo se anota un aviso que dice que la plata se movió. La publicidad de Nu se descarta.
const RE_MOVIMIENTO_NU = /\b(enviaste|le enviaste|transferiste|recibiste|te llego|te llegaron|te enviaron|te consignaron|te transfirieron|compraste|hiciste una compra|tu compra|compra (?:en|de|por|con|aprobada|realizada|exitosa)|pagaste|hiciste un pago|tu pago|pago (?:en|a|de|por|aprobado|realizado|exitoso)|retiraste|sacaste|debitamos|se debito|reembolso|devolucion|abonamos|abono a tu)\b/;
const RE_PROMO_NU = /\b(hasta|gana|ganas|ganar|ganadores?|bonos?|premios?|sorteos?|participa|participar|promo|promocion|descuentos?|cashback|invita|invitar|referidos?|conoce mas|aprovecha|ofertas?|nuvidad)\b/;

function entenderAviso(texto, creado, forzar = false) {
  const t = String(texto || '').replace(/\s+/g, ' ').trim();
  // Nu escribe «Enviaste $100,00» pero también «Recibiste 100,00 en tu cuenta» (sin $): sin $, solo cuenta un valor con centavos.
  const mm = t.match(/\$\s?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/) || t.match(/(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+),(\d{2})(?![\d.,])/);
  // Una compra en dólares: «USD 16,66», «US$16.66» o «16,66 dólares». Se pasa a pesos con la TRM.
  const mu = t.match(/(?:\bUSD|\bUS\$|\bU\$S)\s?(\d[\d.,]*\d|\d)/i) || t.match(/(\d[\d.,]*\d|\d)\s?(?:USD|d[oó]lares)\b/i);
  let usd = null, tasa = null;
  if (mu) {
    const d = tasaDolar();
    if (!d) return { sinTasa: true };
    usd = valorDolar(mu[1]); tasa = Math.round(d.tasa * 100) / 100;
  }
  if (!mm && !mu) return null; // sin valor: es publicidad o un aviso de otra cosa
  const monto = mu ? Math.round(usd * tasa) : Math.round(Number(mm[1].replace(/\./g, '')) + (mm[2] ? Number('0.' + mm[2]) : 0));
  if (!monto) return null;
  const mv = mu || mm;
  const n = norm(t);
  // Lo que no movió plata (rechazos, códigos) y lo que rinde la cajita (eso lo calcula la app).
  if (/(rechaz|no pudimos|no se pudo|fallid|declinad|rendimiento|generaron|intereses|rindio|rinde|rendiste|ganaste|ganancia|codigo|clave)/.test(n)) return null;
  // Publicidad («habrá 6.000 ganadores de bonos de hasta $1.000.000»): el valor no es plata tuya.
  if (!forzar && RE_PROMO_NU.test(n)) return null;
  // Plata que entra o sale de una cajita: no es gasto ni ingreso. Se pregunta de quién era.
  // Una compra en un comercio con «cajita» en el nombre sigue siendo compra.
  const compra = /\b(compra|compraste|pagaste|tu pago|pago (?:en|a|de|por))\b/.test(n);
  if (!compra && /cajita/.test(n) && /\b(guardaste|pasaste|moviste|depositaste|retiraste|sacaste|enviaste|transferiste|ahorraste|metiste|llevaste|agregaste|guardamos|movimos|pasamos)\b/.test(n))
    return { cajita: true, monto, texto: t, creado, sale: /\b(retiraste|sacaste)\b|\b(?:de|desde) tu cajita\b/.test(n), envio: /\b(enviaste|transferiste|le enviaste)\b/.test(n) && /\b(?:de|desde) tu cajita\b/.test(n) };
  if (!compra && /\b(cajita|guardaste)\b/.test(n)) return { dudoso: true, monto, texto: t, creado };
  // Tiene un valor pero no dice que enviaste, recibiste, compraste, pagaste o sacaste: lo decides tú.
  if (!forzar && !RE_MOVIMIENTO_NU.test(n)) return { dudoso: true, monto, texto: t, creado };
  // «Te hicimos una devolución por $3.913 · Reversamos esta compra»: no es plata nueva, cancela una compra.
  if (/(devolucion|reembolso|reversamos|reversion|reverso)/.test(n)) return { reembolso: true, monto, fecha: fechaLocal(creado), creado };
  const ingreso = /(recibiste|te (enviaron|llego|llegaron|consignaron|transfirieron)|abono a tu)/.test(n);
  const envio = /(enviaste|transferiste|le enviaste)/.test(n);
  // El comercio o la persona: lo que va después de «en», «a» o «de», antes o después del valor.
  const sinValor = (t.slice(0, mv.index) + ' ' + t.slice(mv.index + mv[0].length)).replace(/\s+/g, ' ');
  const quien = (sinValor.match(/\b(?:en|a|de|para)\s+(?!tu\b|tus\b|su\b|sus\b|la\b|las\b|en\b|a\b|de\b)([^|.!?$]+?)(?=\s+(?:con|desde|por|el|hoy|ayer|a las|en su|en tu|fue|ha sido)\b|[|.!?$]|$)/i) || [])[1] || '';
  // Sacar en un cajero, o pasarte plata a tu propio Nequi para sacarla: es efectivo, no un gasto todavía.
  const retiro = !ingreso && (/(retiraste|retiro|cajero|sacaste)/.test(n) || (envio && esTitular(quien)));
  // Personas: el nombre tapado se busca en tus movimientos. Comercios («DLO UBER*RIDES»): el asterisco es parte del nombre.
  let desc = ((envio || ingreso) ? nombreAviso(limpiarDesc(quien.trim())) : limpiarComercio(quien)).slice(0, 60);
  if (retiro) return { tipo: 'gasto', monto, desc: envio ? 'Te pasaste a tu Nequi' : 'Sacaste efectivo', cat: 'efectivo', fecha: fechaLocal(creado), creado, retiro: true };
  if (envio && desc) desc = 'Enviaste a ' + desc;
  else if (ingreso && desc) desc = 'Recibiste de ' + desc;
  if (!desc) desc = ingreso ? 'Ingreso' : 'Compra con Nu';
  // Un gasto mucho más grande que tu sueldo no se anota solo: puede ser un error de lectura.
  if (!forzar && !ingreso && monto > 1.5 * Math.max(Number(db.ajustes.ingresoMensual) || 0, 500000)) return { dudoso: true, monto, texto: t, creado };
  return { tipo: ingreso ? 'ingreso' : 'gasto', monto, desc, cat: ingreso ? 'ingreso' : envio ? catEnvio(desc) : categorizar(desc), fecha: fechaLocal(creado), creado, usd, tasa };
}

// «DLO UBER*RIDES» -> «Uber Rides». Quita el intermediario de pago y deja el comercio legible.
function limpiarComercio(s) {
  s = limpiarDesc(String(s || '').trim())
    .replace(/^(?:dlo|dl|payu|mp|mercpago|epayco|wompi|pse)\s*\*\s*|^(?:dlo|dl)\s+/i, '')
    .replace(/\*/g, ' ').replace(/\s+/g, ' ').trim();
  return s === s.toUpperCase() ? tituloNombre(s) : s;
}

// ¿El nombre (completo o tapado: «OMA*** DAR***») es el tuyo? Tu nombre lo aprende la app al leer un extracto.
function esTitular(nombre) {
  const tu = norm(db.ajustes.titular || '').split(' ').filter(Boolean);
  const ws = String(nombre || '').split(/\s+/).filter(Boolean).map(w => ({ ini: norm(w.replace(/\*+$/, '')), tapada: w.includes('*') }));
  if (tu.length < 2 || ws.length < 2) return false;
  return tu.slice(0, 2).every((t, i) => ws[i] && ws[i].ini && (ws[i].tapada ? t.startsWith(ws[i].ini) : t === ws[i].ini));
}

function tituloNombre(s) {
  return s.toLowerCase().replace(/(^|\s)(\S)/g, (_, a, b) => a + b.toUpperCase());
}

// Nu tapa el nombre al que le envías («ELI*** AND***** MAR*******»). Si ya está completo en tus movimientos
// (por un extracto o porque esa persona te envió antes), se usa ese; si no, queda «Eli… And… Mar…».
function nombreAviso(nombre) {
  if (!nombre.includes('*')) return nombre === nombre.toUpperCase() ? tituloNombre(nombre) : nombre;
  const partes = nombre.split(' ').filter(Boolean).map(w => ({ ini: norm(w.replace(/\*+$/, '')), tapada: w.includes('*') }));
  const encaja = (cand) => {
    const ws = norm(cand).split(' ');
    return ws.length >= partes.length && partes.every((p, i) => p.tapada ? ws[i].startsWith(p.ini) : ws[i] === p.ini);
  };
  for (const m of db.movimientos.slice().reverse()) {
    const cand = String(m.desc || '').replace(/^(enviaste a|recibiste de)\s+/i, '');
    if (cand !== m.desc && !cand.includes('*') && encaja(cand)) return nombreAviso(cand);
  }
  return partes.map((p, i) => { const w = nombre.split(' ').filter(Boolean)[i].replace(/\*+$/, ''); return tituloNombre(w) + (p.tapada ? '…' : ''); }).join(' ');
}

// Una devolución guardada que cancela esta compra (misma plata, la compra hasta 5 días antes). Se usa una sola vez.
function usarReembolso(monto, fecha) {
  const x = (db.reembolsos || []).find(r => r.pendiente && r.monto === monto && diaNum(r.fecha) - diaNum(fecha) >= 0 && diaNum(r.fecha) - diaNum(fecha) <= 5);
  if (!x) return false;
  x.pendiente = false;
  return true;
}

// Un envío a una persona va a «Envíos», salvo que le hayas enseñado otra categoría (p. ej. Ana Valencia → comida).
function catEnvio(desc) {
  const k = clave(desc);
  const propia = db.reglas.find(r => r.patron === k && r.cat !== 'ignorar' && db.categorias.some(c => c.id === r.cat));
  return propia ? propia.cat : 'envios';
}

async function leerBuzon() {
  const cfg = nubeCfg();
  if (!cfg) return;
  const r = await gh(cfg.token, `/repos/${cfg.repo}/issues?state=open&per_page=100&sort=created&direction=asc`);
  if (r.status === 403 || r.status === 404 || r.status === 410) { nubeCambiar({ buzon: 'sin-permiso' }); return; }
  if (!r.ok) throw await errorNube(r);
  nubeCambiar({ buzon: 'ok' });
  const avisos = (await r.json()).filter(i => !i.pull_request && TITULO_AVISO.test(i.title || ''));
  if (!avisos.length) return;
  if (avisos.some(i => /usd|us\$|d[oó]lar/i.test(i.body || ''))) await actualizarDolar();
  const nuevos = [], corregidos = [], esperan = new Set(), anulados = [];
  let dudosos = 0, deCajita = 0;
  db.reembolsos = db.reembolsos || [];
  let ultimo = Number(localStorage.getItem(KEY_ULTIMO_AVISO)) || 0;
  for (const i of avisos) {
    if (avisoVisto(i.number)) continue;
    const { texto: cuerpo, creado: hora } = cuerpoAviso(i);
    if (hora > ultimo) ultimo = hora;
    const a = entenderAviso(cuerpo, hora);
    if (a && a.cajita) {
      db.avisosDudosos = db.avisosDudosos || [];
      if (!db.avisosDudosos.some(x => x.n === i.number)) { db.avisosDudosos.unshift({ n: i.number, texto: a.texto, monto: a.monto, creado: a.creado, motivo: 'cajita', sale: a.sale, envio: a.envio }); deCajita++; }
      db.avisosDudosos = db.avisosDudosos.slice(0, 15);
      continue;
    }
    if (a && a.sinTasa) { esperan.add(i.number); continue; } // en dólares y sin tasa: se queda para la próxima
    if (a && a.dudoso) {
      db.avisosDudosos = db.avisosDudosos || [];
      if (!db.avisosDudosos.some(x => x.n === i.number)) { db.avisosDudosos.unshift({ n: i.number, texto: a.texto, monto: a.monto, creado: a.creado }); dudosos++; }
      db.avisosDudosos = db.avisosDudosos.slice(0, 15);
      continue;
    }
    if (!a) continue;
    // Devolución: quita la compra que reversaron (misma plata, hasta 5 días antes). Si esa compra no se anotó,
    // la devolución queda guardada y cancela la compra cuando aparezca (en un aviso o en el extracto).
    if (a.reembolso) {
      if (db.reembolsos.some(x => x.monto === a.monto && Math.abs(x.creado - a.creado) < 180000)) continue; // el mismo aviso dos veces
      const compra = db.movimientos.filter(m => m.tipo === 'gasto' && m.monto === a.monto && !m.retiro && !m.efectivo
        && diaNum(a.fecha) - diaNum(m.fecha) >= 0 && diaNum(a.fecha) - diaNum(m.fecha) <= 5)
        .sort((x, y) => (y.creado || 0) - (x.creado || 0))[0];
      if (compra) { db.movimientos = db.movimientos.filter(m => m !== compra); anulados.push(compra); }
      db.reembolsos.unshift({ n: i.number, monto: a.monto, fecha: a.fecha, creado: a.creado, pendiente: !compra, anulo: compra ? compra.desc : '' });
      db.reembolsos = db.reembolsos.slice(0, 40);
      continue;
    }
    // Algo que antes marcaste para no contar (p. ej. mercado con plata de tu papá): esta vez decides tú.
    if (esIgnorada(a.desc)) {
      db.avisosDudosos = db.avisosDudosos || [];
      if (!db.avisosDudosos.some(x => x.n === i.number)) { db.avisosDudosos.unshift({ n: i.number, texto: cuerpo.trim(), monto: a.monto, creado: a.creado, motivo: 'ignorada', desc: a.desc }); dudosos++; }
      db.avisosDudosos = db.avisosDudosos.slice(0, 15);
      continue;
    }
    // Una compra que ya te devolvieron (la devolución llegó antes o sin la compra).
    if (a.tipo === 'gasto' && usarReembolso(a.monto, a.fecha)) continue;
    // El mismo pago avisado dos veces, o uno que ya anotaste tú a mano.
    const repetido = db.movimientos.some(m => m.tipo === a.tipo && m.monto === a.monto && !m.efectivo && (
      (m.origen === 'aviso' && Math.abs((m.creado || 0) - a.creado) < 180000) ||
      ((m.origen === 'frase' || m.origen === 'manual') && Math.abs(diaNum(m.fecha) - diaNum(a.fecha)) <= 1)));
    if (repetido) continue;
    // El cobro real en pesos de algo que anotaste en dólares: se corrige ese, no se anota otro.
    const estimado = a.tipo === 'gasto' && !a.usd && !a.retiro ? parDolar(a.monto, a.fecha) : null;
    if (estimado) { ajustarCobro(estimado, a.monto); estimado.aviso = i.number; corregidos.push(estimado); continue; }
    // Un aviso en dólares de algo que ya anotaste en dólares.
    if (a.usd && db.movimientos.some(m => m.usd === a.usd && Math.abs(diaNum(m.fecha) - diaNum(a.fecha)) <= 1)) continue;
    const m = { id: nuevoId(), tipo: a.tipo, monto: a.monto, cat: a.cat, desc: a.desc, fecha: a.fecha, origen: 'aviso', aviso: i.number, creado: a.creado };
    if (a.usd) { m.usd = a.usd; m.tasa = a.tasa; }
    if (a.retiro) m.retiro = true;
    // Si antes marcaste a esta persona como plata de tu familia, esta vez también.
    if (m.tipo === 'ingreso' && db.movimientos.some(x => x.tipo === 'ingreso' && x.ajeno && clave(x.desc) === clave(m.desc))) m.ajeno = true;
    db.movimientos.push(m); nuevos.push(m);
  }
  if (ultimo) localStorage.setItem(KEY_ULTIMO_AVISO, String(ultimo));
  // Una compra que llegó y se devolvió en el mismo lote no cuenta como anotada.
  for (let k = nuevos.length - 1; k >= 0; k--) if (!db.movimientos.includes(nuevos[k])) nuevos.splice(k, 1);
  if (nuevos.length || corregidos.length || dudosos || deCajita || anulados.length || db.reembolsos.some(x => avisos.some(i => i.number === x.n))) {
    guardar();
    clearTimeout(tSubida); tSubida = null;
    await subirNube();
    if (!nubeCfg() || nubeCfg().error) return; // si no quedó guardado en GitHub, los avisos se quedan para la próxima
    if (!modal.open) render();
    if (anulados.length && !nuevos.length) toast(anulados.length === 1 ? `Nu te devolvió ${f(anulados[0].monto)}: quité ${anulados[0].desc}` : `Nu te devolvió ${anulados.length} compras: las quité`);
    else if (deCajita && !dudosos && !nuevos.length && !corregidos.length) toast(deCajita === 1 ? 'Nu te avisó un movimiento de tu cajita: dime de quién era la plata en Movimientos' : `Nu te avisó ${deCajita} movimientos de tu cajita: míralos en Movimientos`);
    else if (dudosos && !nuevos.length && !corregidos.length) toast(dudosos === 1 ? 'Llegó un aviso de Nu que no entendí: míralo en Movimientos' : `Llegaron ${dudosos} avisos de Nu que no entendí: míralos en Movimientos`);
    else if (corregidos.length === 1 && !nuevos.length) toast(`Ajusté ${corregidos[0].desc} a lo que cobró Nu: ${f(corregidos[0].monto)}`);
    else if (nuevos.length + corregidos.length === 1) toast(`Anoté de Nu: ${nuevos[0].desc}, ${f(nuevos[0].monto)}`);
    else toast(`Anoté ${nuevos.length} y ajusté ${corregidos.length} con tus avisos de Nu`);
  }
  for (const i of avisos) {
    if (esperan.has(i.number)) continue;
    await gh(cfg.token, `/repos/${cfg.repo}/issues/${i.number}`, { method: 'PATCH', body: JSON.stringify({ state: 'closed', state_reason: 'completed' }) }).catch(() => {});
  }
}

/* ---------------- Cuenta Nu y cajita ---------------- */
// Tu plata no es solo el mes: hay un saldo en la Cuenta Nu, plata guardada en una cajita que rinde todos los días
// (una parte tuya y otra de tus papás) y efectivo. Pasar plata a la cajita o sacarla no es gasto ni ingreso.

const TASA_CAJITA = 9.35; // % efectivo anual de las cajitas de Nu desde el 6 de octubre de 2026 (se cambia en Ajustes)
const PARTES_CAJITA = [{ id: 'mia', nombre: 'Tuya' }, { id: 'papas', nombre: 'De tus papás' }];

function cajita() { return db.cajita && Array.isArray(db.cajita.partes) ? db.cajita : null; }
function crearCajita() {
  db.cajita = { tasa: TASA_CAJITA, desde: hoy(), partes: PARTES_CAJITA.map(p => ({ ...p, base: 0, aporte: 0, aporteDesde: hoy() })), movs: [] };
  return db.cajita;
}
function crece(c, desde, hasta) { return Math.pow(1 + (Number(c.tasa) || 0) / 100, Math.max(0, diaNum(hasta) - diaNum(desde)) / 365); }
function tasaDiaria() { const c = cajita(); return c ? Math.pow(1 + (Number(c.tasa) || 0) / 100, 1 / 365) - 1 : 0; }
function nombreParte(id) { return id === 'papas' ? 'de tus papás' : 'tuya'; }

// Lo que hay en una parte de la cajita en una fecha: cada peso que entró crece día a día con la tasa.
function valorParte(id, fecha = hoy()) {
  const c = cajita(); if (!c) return 0;
  const p = c.partes.find(x => x.id === id); if (!p) return 0;
  let s = (Number(p.base) || 0) * crece(c, c.desde, fecha);
  for (const m of c.movs || []) if (m.parte === id && !m.cerrado && m.fecha <= fecha) s += m.monto * crece(c, m.fecha, fecha);
  return Math.max(0, s);
}
function valorCajita(fecha = hoy()) { const c = cajita(); return c ? c.partes.reduce((s, p) => s + valorParte(p.id, fecha), 0) : 0; }
// Lo que rindió entre dos fechas, sin contar lo que metiste o sacaste.
function rindioCajita(desde, hasta = hoy()) {
  const c = cajita(); if (!c) return 0;
  if (desde < c.desde) desde = c.desde;
  const neto = (c.movs || []).filter(m => !m.cerrado && m.fecha > desde && m.fecha <= hasta).reduce((s, m) => s + m.monto, 0);
  return Math.max(0, valorCajita(hasta) - valorCajita(desde) - neto);
}

// Meter (monto > 0) o sacar (monto < 0) plata de una parte de la cajita.
function moverCajita(monto, parte, desc, fecha = hoy(), origen = 'frase', extra = {}) {
  const c = cajita() || crearCajita();
  const p = c.partes.find(x => x.id === parte) || c.partes[0];
  // Anterior a tu último cuadre: ese valor ya lo traía, se guarda solo como registro.
  // (Un aviso se compara por la hora en que llegó; una frase, por el día que dice.)
  const cuadre = Number(c.ultimoCuadre) || 0;
  const yaContado = cuadre > 0 && (extra.creado ? extra.creado < cuadre : fecha < fechaLocal(cuadre));
  if (monto < 0 && !yaContado && -monto > valorParte(p.id, hoy()) + 1) return { error: `En la cajita ${nombreParte(p.id)} hay ${f(valorParte(p.id, fecha))}: no alcanza para sacar ${f(-monto)}.` };
  const m = { id: nuevoId(), fecha, monto: Math.round(monto), parte: p.id, desc, origen, creado: Date.now(), ...extra };
  if (yaContado) { m.cerrado = true; m.yaContado = true; }
  c.movs = c.movs || [];
  c.movs.push(m);
  c.movs = c.movs.slice(-300);
  p.aporte = (Number(p.aporte) || 0) + m.monto;
  return { m };
}

// Lo que rindió este mes: lo guardado de antes de reiniciar la cuenta, más lo de desde entonces.
function inicioMesCajita() { return fechaMenos(partes(hoy()).d); } // último día del mes pasado
function rindioMes() {
  const c = cajita(); if (!c) return 0;
  return (Number((c.rindio || {})[mesDe(hoy())]) || 0) + rindioCajita(inicioMesCajita());
}

// Desde hoy la cajita tiene estos valores (las partes que no vienen quedan como estaban). Si lo escribes tú en Ajustes,
// eso es lo que pusiste en esa parte; si es un cuadre con lo que dice Nu, lo que cambió fue rendimiento.
function fijarCajita(valores, cuadre = false) {
  const c = cajita() || crearCajita();
  const ym = mesDe(hoy());
  c.rindio = c.rindio || {};
  c.rindio[ym] = (Number(c.rindio[ym]) || 0) + rindioCajita(inicioMesCajita());
  for (const k of Object.keys(c.rindio)) if (k < mesMover(ym, -12)) delete c.rindio[k];
  const nuevos = {};
  for (const p of c.partes) nuevos[p.id] = Math.max(0, Math.round(valores[p.id] ?? valorParte(p.id)));
  for (const p of c.partes) {
    if (!cuadre && valores[p.id] !== undefined) { p.aporte = nuevos[p.id]; p.aporteDesde = hoy(); }
    p.base = nuevos[p.id];
  }
  for (const m of c.movs || []) m.cerrado = true;
  c.desde = hoy();
}

function cuadrarCajita(total, parte = '') {
  const c = cajita();
  if (parte) {
    const antes = valorParte(parte);
    // Si esa parte estaba vacía, lo que dices es lo que pusiste (no rendimiento).
    fijarCajita({ [parte]: total }, antes > 0);
    cajita().ultimoCuadre = Date.now();
    return `Listo: lo ${parte === 'papas' ? 'de tus papás' : 'tuyo'} en la cajita quedó en ${f(total)} (antes calculaba ${f(antes)}).`;
  }
  const est = valorCajita();
  if (!c || est <= 0) { fijarCajita({ mia: total, papas: 0 }); cajita().ultimoCuadre = Date.now(); return `Listo: anoté ${f(total)} en tu cajita. Si una parte es de tus papás, sepárala en Ajustes.`; }
  const dif = Math.round(total - est);
  const v = {};
  for (const p of c.partes) v[p.id] = valorParte(p.id) * total / est;
  fijarCajita(v, true);
  c.ultimoCuadre = Date.now();
  // Una diferencia chiquita a favor es rendimiento que yo no calculé (la tasa exacta de Nu).
  if (dif > 0 && dif <= est * 0.01) c.rindio[mesDe(hoy())] = (Number(c.rindio[mesDe(hoy())]) || 0) + dif;
  if (Math.abs(dif) < 2) return `Ya cuadra: la cajita tiene ${f(total)}.`;
  return `Listo, la cajita quedó en ${f(total)}: ${dif > 0 ? `${f(dif)} más` : `${f(-dif)} menos`} de lo que yo calculaba. Repartí la diferencia entre lo tuyo y lo de tus papás.`;
}

// Lo que debería haber en la Cuenta Nu: el último saldo que me dijiste, más lo que entró y menos lo que salió después
// (lo pagado en efectivo no sale de Nu; lo que pasaste a la cajita sí).
function saldoNuCalculado() {
  const s = db.saldoNu;
  if (!s) return null;
  const despues = m => m.fecha > s.fecha || (m.fecha === s.fecha && (m.creado || 0) > s.creado);
  let v = Number(s.monto) || 0;
  for (const m of db.movimientos) {
    if (m.efectivo || !despues(m)) continue;
    v += m.tipo === 'ingreso' ? m.monto : -m.monto;
  }
  for (const m of cajita()?.movs || []) if (despues(m)) v -= m.monto;
  return Math.round(v);
}

// «Pasé 200 mil a la cajita», «saqué 100 mil de la cajita», «mi mamá metió 500 mil a la cajita»,
// «en la cajita tengo 6 millones». Solo cuenta si habla de TU cajita («la/mi cajita», «cajita de Nu»):
// «5 mil en una cajita de regalo» es un gasto normal. Si la frase no es de la cajita, null.
const RE_TU_CAJITA = /\b(?:la|mi|las|mis|tu|tus|esa|esta)\s+cajitas?\b|\bcajitas?\s+de\s+(?:nu|ahorros?)\b/;
const DET_CAJITA = '(?:la|mi|las|mis|tu|tus|esa|esta)\\s+cajitas?';

// «1,2 millones» se queda como 1,2; «389.082,50» pierde los centavos.
function sinCentavos(texto) {
  return String(texto).replace(/(\d),(\d{1,2})\b(?!\s*(?:mil|millon|millones|millón|k|lucas|palos)\b)/gi, '$1');
}
// «0», «cero», «nada», «ni un peso», sin ninguna otra cifra.
function esCero(texto) {
  const n = norm(texto);
  return !/[1-9]/.test(String(texto)) && !/\b(mil|millon|millones|lucas|palos)\b/.test(n) && /(^|\s)(0+|cero|nada|ni un peso)(\s|$)/.test(n);
}

function fraseCajita(texto) {
  const n = norm(texto);
  if (!RE_TU_CAJITA.test(n)) return null;
  const papas = /\b(mama|papa|papas|madre|padre|familia)\b/.test(n);
  const parte = papas ? 'papas' : 'mia';
  const deCajita = new RegExp(`\\b(?:de|desde)\\s+${DET_CAJITA}\\b`).test(n);
  const aCajita = new RegExp(`\\b(?:a|en|para|pa)\\s+${DET_CAJITA}\\b`).test(n);
  const queda = RE_QUEDA.test(n) || /\b(saldo|hay|tiene|quedo en|quedo con|es|son|esta en|estan en|llega a)\b/.test(n);
  // En un cuadre, «lo de mis papás» o «lo mío» fija solo esa parte; si no, es el total.
  const parteCuadre = papas ? 'papas' : /\b(lo mio|mi parte|la mia)\b/.test(n) ? 'mia' : '';
  const mueve = /\b(pase|paso|meti|metio|guarde|saque|saco|retire|movi|puse|puso|deposite|ahorre)\b/.test(n);
  if (esCero(texto)) return mueve ? null : { accion: 'cuadrar', monto: 0, parte: parteCuadre };
  // «en Nu tengo 150 mil y en la cajita…» sin partir: no se puede saber qué cifra es de qué.
  if (/\bnu\b/.test(n.replace(/\bcajitas?\s+de\s+nu\b/g, '')) && !mueve) return { error: 'Escribe por separado lo de Nu y lo de la cajita: «en Nu tengo 150 mil» y «en la cajita tengo 6 millones».' };
  const r = entenderFrase(sinCentavos(texto));
  if (r.error) return { error: 'No entendí el valor. Escribe algo como «pasé 200 mil a la cajita» o «en la cajita tengo 6 millones».' };
  if (deCajita && /\b(saque|saco|sacamos|sacaron|retire|retiro|pase|paso|movi|baje|quite|traje|devolvi|use)\b/.test(n)) return { accion: 'sacar', monto: r.monto, parte, fecha: r.fecha };
  if (aCajita && /\b(pase|paso|meti|metio|metieron|guarde|guardo|ahorre|puse|puso|pusieron|deposite|movi|mande|envie|agregue|consigne|consigno|sume)\b/.test(n)) return { accion: 'meter', monto: r.monto, parte, fecha: r.fecha };
  if (queda) {
    // Al cuadrar va una sola cifra: «6 millones, 4 son de mi mamá» o «2 míos y 4 de mis papás» se hace por partes.
    const cifras = (sinCentavos(texto).match(/\d+(?:[.,]\d+)*/g) || []).length;
    if (cifras > 1 || (papas && /\b(mio|mios|mia|mias)\b/.test(n))) return { error: 'Cuadra cada parte por separado: «lo mío en la cajita es 2 millones» y «lo de mis papás en la cajita es 4 millones».' };
    return { accion: 'cuadrar', monto: r.monto, parte: parteCuadre };
  }
  // Mover plata sin decir para dónde.
  if (/\b(pase|paso|meti|guarde|saque|retire|movi)\b/.test(n)) return { error: '¿Metiste o sacaste? Escribe «pasé 200 mil a la cajita» o «saqué 100 mil de la cajita».' };
  // Sin verbo de la cajita («15 mil en la cajita feliz»): es un gasto normal.
  return null;
}

// Aplica una o varias frases de la cajita. Devuelve los textos para mostrar y los movimientos (para «Deshacer»).
function aplicarCajita(lista) {
  const avisos = [], ids = [];
  for (const caj of lista) {
    if (caj.accion === 'cuadrar') {
      const antes = caj.parte ? valorParte(caj.parte) : valorCajita();
      if (antes > 0 && Math.abs(caj.monto - antes) > antes * 0.5 && !confirm(`La cajita${caj.parte ? ` (${nombreParte(caj.parte)})` : ''} quedaría en ${f(caj.monto)} y yo calculaba ${f(antes)}. ¿Es correcto?`)) { avisos.push('No cambié la cajita.'); continue; }
      avisos.push(cuadrarCajita(caj.monto, caj.parte));
      continue;
    }
    const sacar = caj.accion === 'sacar';
    const desc = sacar ? 'Sacaste de la cajita' : caj.parte === 'papas' ? 'Plata de tus papás a la cajita' : 'Pasaste a la cajita';
    const r = moverCajita(sacar ? -caj.monto : caj.monto, caj.parte, desc, caj.fecha);
    if (r.error) return { error: r.error, avisos, ids };
    ids.push(r.m.id);
    avisos.push(sacar
      ? `Listo: sacaste ${f(caj.monto)} de la cajita${caj.parte === 'papas' ? ' (de lo de tus papás)' : ''}. Volvió a tu Cuenta Nu: no cuenta como ingreso.`
      : `Listo: ${f(caj.monto)} a la cajita${caj.parte === 'papas' ? ' (de lo de tus papás)' : ''}. Sale de tu Cuenta Nu, pero no cuenta como gasto.`);
  }
  return { avisos, ids };
}

function deshacerCajita(ids) {
  const c = cajita(); if (!c) return 0;
  let n = 0;
  for (const id of ids || []) {
    const m = c.movs.find(x => x.id === id);
    if (!m) continue;
    const p = c.partes.find(x => x.id === m.parte);
    if (p) p.aporte = (Number(p.aporte) || 0) - m.monto;
    // Si ya estaba sumado en la base (después de un cuadre o un cambio de tasa), se le quita con lo que rindió.
    if (p && m.cerrado && !m.yaContado) p.base = Math.max(0, (Number(p.base) || 0) - m.monto * crece(c, m.fecha, c.desde));
    c.movs = c.movs.filter(x => x !== m);
    n++;
  }
  return n;
}

// Un valor escrito a mano: «1.250.000», «1,2 millones», «150 mil», «0». null si no se entiende.
function valorEscrito(t) {
  const s = String(t ?? '').trim();
  if (!s) return null;
  if (esCero(s)) return 0;
  if (/[a-z]/i.test(s.replace(/\$|cop/gi, ''))) { const r = entenderFrase(sinCentavos(s)); return r.error ? null : r.monto; }
  if (!/\d/.test(s) || /[^\d\s$.,]/.test(s)) return null;
  return Number(s.replace(/[,.]\d{1,2}$/, '').replace(/\D/g, ''));
}

function fmtTasa(t) { return `${String(Math.round((Number(t) || 0) * 100) / 100).replace('.', ',')} %`; }

function tarjetaPlata() {
  const c = cajita(), nu = saldoNuCalculado(), ef = bolsillo();
  if (!c && nu === null) return `<section class="card plata" aria-label="Tu plata"><h2>Tu plata</h2>
    <p class="small">Dime cuánto tienes y llevo la cuenta de tu Cuenta Nu y tu cajita: escribe arriba «en Nu tengo 150 mil» y «en la cajita tengo 2 millones».</p></section>`;
  const mia = valorParte('mia'), papas = valorParte('papas'), caj = mia + papas;
  const tuya = (nu || 0) + mia + ef;
  return `<section class="card plata" aria-label="Tu plata">
    <h2>Tu plata</h2>
    <div class="plata-fila"><span>Cuenta Nu</span>${nu === null ? '<button type="button" class="enlace" data-acc="cuadrar">¿Cuánto tienes?</button>' : `<b class="${nu < 0 ? 'neg' : ''}">${f(nu)}</b>`}</div>
    ${c ? `<div class="plata-fila"><span>Cajita</span><b>${f(caj)}</b></div>
      <div class="plata-sub"><span>Tuya ${f(mia)}</span><span>De tus papás ${f(papas)}</span></div>
      <p class="small plata-rinde">Rinde unos <b>${f(caj * tasaDiaria())} al día</b> (${fmtTasa(c.tasa)} efectivo anual). Este mes lleva ${f(rindioMes())}.</p>` : ''}
    ${ef > 0 ? `<div class="plata-fila"><span>Efectivo</span><b>${f(ef)}</b></div>` : ''}
    <div class="plata-fila total"><span>Lo tuyo en total</span><b>${f(tuya)}</b></div>
    ${nu !== null && nu < 0 ? '<p class="nota ojo">La Cuenta Nu me da negativo: seguro falta anotar algo que te entró. Toca «Cuadrar Nu» y dime cuánto dice la app de Nu.</p>' : ''}
    <div class="acciones" style="justify-content:flex-start">
      <button type="button" class="btn" data-acc="cuadrar">Cuadrar Nu</button>
      <button type="button" class="btn" data-acc="cuadrar-cajita">Cuadrar cajita</button>
    </div>
    <p class="small muted" style="margin:8px 0 0">Para mover plata escribe arriba «pasé 200 mil a la cajita» o «saqué 100 mil de la cajita».</p>
  </section>`;
}

function movsCajitaHtml() {
  const L = (cajita()?.movs || []).slice().sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.creado || 0) - (a.creado || 0)).slice(0, 8);
  if (!L.length) return '';
  return `<h3 class="sub-titulo">Lo último que entró o salió</h3>` + L.map(m => `<div class="regla">
    <span>${esc(fechaCorta(m.fecha))} · ${esc(m.desc)} · <b>${m.monto > 0 ? '+' : '−'}${f(Math.abs(m.monto))}</b> (${esc(nombreParte(m.parte))})</span>
    <button type="button" data-acc="borrar-cajita" data-id="${esc(m.id)}">Borrar</button>
  </div>`).join('');
}

function tarjetaCajitaAjustes() {
  const c = cajita();
  const v = id => c ? Math.round(valorParte(id)) : 0;
  const ganado = id => { const p = c?.partes.find(x => x.id === id); return p ? valorParte(id) - (Number(p.aporte) || 0) : 0; };
  const desdeP = id => { const p = c?.partes.find(x => x.id === id); return (p && p.aporteDesde) || c.desde; };
  return `<section class="card">
    <h2>Cajita de Nu</h2>
    <p class="small muted">Lo que tienes guardado en la cajita, separado en lo tuyo y lo de tus papás. La app le suma lo que rinde cada día. Si Nu cambia la tasa, cámbiala aquí.</p>
    <label class="campo"><span>Lo tuyo hoy</span>
      <input data-cajita="mia" inputmode="numeric" class="monto-input" value="${v('mia') ? fmtN.format(v('mia')) : ''}" placeholder="0">
      ${c && ganado('mia') >= 1 ? `<div class="ayuda">Ha rendido ${f(ganado('mia'))} desde el ${esc(fechaCorta(desdeP('mia')))}.</div>` : ''}
    </label>
    <label class="campo"><span>Lo de tus papás hoy</span>
      <input data-cajita="papas" inputmode="numeric" class="monto-input" value="${v('papas') ? fmtN.format(v('papas')) : ''}" placeholder="0">
      ${c && ganado('papas') >= 1 ? `<div class="ayuda">Ha rendido ${f(ganado('papas'))} desde el ${esc(fechaCorta(desdeP('papas')))}.</div>` : ''}
    </label>
    <label class="campo"><span>Tasa (% efectivo anual)</span>
      <input id="aj-tasa" inputmode="decimal" value="${esc(String(c ? c.tasa : TASA_CAJITA).replace('.', ','))}">
      <div class="ayuda">Con esa tasa, cada millón rinde unos ${f(1e6 * (Math.pow(1 + (Number(c ? c.tasa : TASA_CAJITA) || 0) / 100, 1 / 365) - 1))} al día. La ves en la app de Nu, en la cajita.</div>
    </label>
    ${movsCajitaHtml()}
  </section>`;
}

/* ---------------- App de Android: lector de avisos propio ---------------- */
// Instalada como app de Android, la página tiene window.Nativo: lee sola las notificaciones de Nu (ya no hace falta
// MacroDroid), dicta por voz y guarda copias en Descargas. En el navegador, Nativo no existe y todo sigue igual.

const NATIVO = (() => { try { return window.Nativo && typeof window.Nativo.estado === 'function' ? window.Nativo : null; } catch { return null; } })();
const KEY_ULTIMO_AVISO = 'misFinanzas.ultimoAviso';
const APK = 'descargas/mis-finanzas.apk';

function estadoNativo() { try { return NATIVO ? JSON.parse(NATIVO.estado()) : null; } catch { return null; } }
// La app de Android sube los avisos al buzón con la misma llave de GitHub que usa esta página.
function avisarNativo() { if (!NATIVO) return; const c = nubeCfg(); try { NATIVO.configurar(c?.token || '', c?.repo || ''); } catch { /* versión vieja */ } }
window.avisosNativosSubidos = n => { if (n > 0) { ultimaRevision = 0; revisarNube(); } };
window.dictadoNativo = t => {
  const modo = ui.modoDictado; ui.modoDictado = null;
  document.querySelectorAll('.mic.escuchando').forEach(b => b.classList.remove('escuchando'));
  if (t) anotarFrase(t, modo === 'efectivo' ? { efectivo: true, donde: 'efectivo' } : {});
};

function ultimoAvisoConocido() {
  let t = Number(localStorage.getItem(KEY_ULTIMO_AVISO)) || 0;
  for (const m of db.movimientos) if (m.origen === 'aviso' && (m.creado || 0) > t) t = m.creado;
  const e = estadoNativo();
  if (e && e.ultimoAviso > t) t = e.ultimoAviso;
  return t;
}

// Si los avisos dejan de llegar (como pasó cuando MacroDroid se venció), se avisa en Inicio.
function notaLector() {
  const cfg = nubeCfg();
  const e = estadoNativo();
  const estilo = 'style="display:block;text-decoration:none;color:inherit"';
  if (e && !e.permiso) return `<a class="nota alerta" href="#ajustes" ${estilo}>La app todavía no puede leer los avisos de Nu: falta darle permiso. Toca aquí.</a>`;
  if (!cfg || cfg.buzon === 'sin-permiso') return '';
  const t = ultimoAvisoConocido();
  if (!t) return '';
  const dias = Math.floor((Date.now() - t) / 864e5);
  if (dias < 3) return '';
  return `<a class="nota ojo" href="#ajustes" ${estilo}>Hace ${dias} días no llega ningún aviso de Nu. Si sí has usado Nu, el lector de avisos no está funcionando: revísalo en Ajustes.</a>`;
}

function tarjetaLector() {
  const cfg = nubeCfg();
  const e = estadoNativo();
  if (e) {
    return `<section class="card lector">
      <h2>Lector de avisos de Nu</h2>
      ${e.permiso
        ? '<p class="small">Activo: esta app lee sola las notificaciones de Nu. Ya no necesitas MacroDroid.</p>'
        : `<p class="nota alerta">Falta un permiso: la app todavía no puede leer las notificaciones de Nu.</p>
          <ol class="small pasos">
            <li>Toca «Dar permiso» y activa «Mis finanzas».</li>
            <li>Si Android dice «Ajuste restringido»: toca «Info de la app», luego los tres puntos de arriba a la derecha y «Permitir ajustes restringidos». Vuelve aquí y toca «Dar permiso» otra vez.</li>
          </ol>`}
      <p class="small">Último aviso de Nu: <b>${e.ultimoAviso ? esc(cuandoFue(e.ultimoAviso)) : 'todavía ninguno'}</b>${e.ultimoTitulo ? ` («${esc(e.ultimoTitulo)}»)` : ''}.${e.pendientes ? ` Hay ${e.pendientes} esperando para subirse.` : ''}</p>
      ${!cfg ? '<p class="small muted">Conecta tu GitHub (más abajo) para que los avisos se anoten solos.</p>' : ''}
      ${e.error ? `<p class="nota ojo">${esc(e.error)}</p>` : ''}
      <div class="acciones" style="justify-content:flex-start">
        ${e.permiso ? '' : '<button type="button" class="btn primario" data-acc="permiso-avisos">Dar permiso</button><button type="button" class="btn" data-acc="info-app">Info de la app</button>'}
        <button type="button" class="btn" data-acc="bateria">Que el ahorro de batería no la apague</button>
        ${e.pendientes && cfg ? '<button type="button" class="btn" data-acc="subir-avisos">Subir ahora</button>' : ''}
      </div>
    </section>`;
  }
  const t = ultimoAvisoConocido();
  return `<section class="card lector">
    <h2>Lector de avisos de Nu</h2>
    <p class="small">Instala la app de Android de Mis finanzas y ella misma lee las notificaciones de Nu: ya no necesitas MacroDroid.${t ? ` El último aviso que llegó fue ${esc(cuandoFue(t))}.` : ''}</p>
    <a class="btn primario bloque" href="${APK}" download="mis-finanzas.apk">Descargar la app de Android</a>
    <ol class="small pasos">
      <li>Abre el archivo cuando baje y toca «Instalar». Si Android pregunta, permite instalar apps desde Chrome.</li>
      <li>${cfg ? 'Toca «Copiar mi llave» aquí abajo. En la app nueva ve a Ajustes, pégala en «Copia en tu GitHub» y toca «Conectar»: se traen todos tus datos.' : 'En la app nueva ve a Ajustes y conecta tu GitHub.'}</li>
      <li>En la app nueva, en Ajustes, toca «Dar permiso» en «Lector de avisos de Nu».</li>
      <li>Apaga la macro «Avisos Nu» de MacroDroid. Desde ahí usa solo la app nueva.</li>
    </ol>
    ${cfg ? '<div class="acciones" style="justify-content:flex-start"><button type="button" class="btn" data-acc="copiar-llave">Copiar mi llave</button></div><p class="small muted">La llave queda copiada en este celular: pégala solo en la app nueva y no la mandes por chat.</p>' : ''}
  </section>`;
}

/* ---------------- Render y eventos ---------------- */

const TITULOS = { inicio: 'Mis finanzas', movimientos: 'Movimientos', importar: 'Extracto', consejos: 'Consejos', ajustes: 'Ajustes' };

function render() {
  const v = ui.vista;
  $('#titulo').textContent = TITULOS[v];
  document.title = v === 'inicio' ? 'Mis finanzas' : `${TITULOS[v]} · Mis finanzas`;
  document.querySelectorAll('.tabs a').forEach(a => { if (a.dataset.tab === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const fn = { inicio: vInicio, movimientos: vMovimientos, importar: vImportar, consejos: vConsejos, ajustes: vAjustes }[v];
  vista.innerHTML = fn();
  $('#fab').hidden = v === 'importar' && !!ui.preview;
}

function irA(hash) {
  const v = (hash || '').replace('#', '') || 'inicio';
  ui.vista = TITULOS[v] ? v : 'inicio';
  render();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', () => irA(location.hash));
vista.addEventListener('submit', e => {
  if (e.target.dataset.form === 'nube') { e.preventDefault(); conectarNube(e.target.elements.llave.value); return; }
  if (e.target.dataset.form === 'efectivo') {
    e.preventDefault();
    anotarFrase(e.target.elements.frase.value, { efectivo: true, donde: 'efectivo' });
    return;
  }
  if (e.target.dataset.form !== 'rapido') return;
  e.preventDefault();
  anotarFrase(e.target.elements.frase.value);
  const n = $('#frase'); if (n && !ui.ultimo?.error) n.blur();
});
$('#fab').addEventListener('click', () => abrirMovimiento(null));
modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });

vista.addEventListener('click', async e => {
  const b = e.target.closest('[data-acc]');
  if (!b) return;
  const acc = b.dataset.acc;
  if (acc === 'mes-ant') { ui.mes = mesMover(ui.mes, -1); render(); }
  else if (acc === 'mes-sig') { ui.mes = mesMover(ui.mes, 1); render(); }
  else if (acc === 'editar') abrirMovimiento(b.dataset.id);
  else if (acc === 'deshacer') {
    const ids = new Set(ui.ultimo?.ids || []);
    const antes = db.movimientos.length;
    db.movimientos = db.movimientos.filter(x => !ids.has(x.id));
    const n = (antes - db.movimientos.length) + deshacerCajita(ui.ultimo?.cajitaIds);
    ui.ultimo = null; guardar(); render(); toast(n ? 'Listo, lo quité' : 'Eso ya no estaba');
  }
  else if (acc === 'borrar-cajita') { if (confirm('¿Borrar este movimiento de la cajita?')) { deshacerCajita([b.dataset.id]); guardar(); render(); toast('Listo, lo quité'); } }
  else if (acc === 'dudoso-gasto') anotarDudoso(Number(b.dataset.i), 'gasto');
  else if (acc === 'dudoso-ingreso') anotarDudoso(Number(b.dataset.i), 'ingreso');
  else if (acc === 'dudoso-quitar') {
    const [x] = db.avisosDudosos.splice(Number(b.dataset.i), 1);
    if (x && x.n) db.avisosVistos = [...(db.avisosVistos || []), x.n].slice(-200);
    guardar(); render(); toast('Listo, lo quité');
  }
  else if (acc === 'alternar-efectivo') {
    const ms = (ui.ultimo?.ids || []).map(id => db.movimientos.find(x => x.id === id)).filter(m => m && m.tipo === 'gasto' && !m.retiro && !m.usd && m.cat !== 'efectivo');
    const poner = !ms.every(m => m.efectivo);
    for (const m of ms) { if (poner) m.efectivo = true; else delete m.efectivo; }
    guardar(); render(); toast(poner ? 'Listo: lo descuento de tu efectivo' : 'Listo: quedó como pagado con Nu');
  }
  else if (acc === 'cuadrar') {
    const t = prompt('¿Cuánto tienes en Nu ahora mismo? Escribe el saldo que dice la app de Nu (sin contar la cajita).');
    if (t !== null) {
      const v = valorEscrito(t);
      if (v === null) toast('No entendí el valor');
      else cuadrarNu(v);
    }
  }
  else if (acc === 'dictar') dictar(b);
  else if (acc === 'cuadrar-cajita') {
    const t = prompt('¿Cuánto hay en tu cajita ahora mismo? Escribe lo que dice la app de Nu (todo junto: lo tuyo y lo de tus papás).');
    if (t !== null) {
      const v = valorEscrito(t);
      const est = valorCajita();
      if (v === null) toast('No entendí el valor');
      else if (est > 0 && Math.abs(v - est) > est * 0.5 && !confirm(`La cajita quedaría en ${f(v)} y yo calculaba ${f(est)}. ¿Es correcto?`)) toast('No cambié nada');
      else { const aviso = cuadrarCajita(v); guardar(); ui.ultimo = { aviso, donde: 'inicio' }; render(); }
    }
  }
  else if (acc === 'dudoso-cajita-envio') anotarEnvioCajita(Number(b.dataset.i));
  else if (acc === 'dudoso-cajita') anotarDudosoCajita(Number(b.dataset.i), b.dataset.parte, Number(b.dataset.signo));
  else if (acc === 'permiso-avisos') { try { NATIVO.abrirPermiso(); } catch { /* sin app */ } }
  else if (acc === 'info-app') { try { NATIVO.abrirInfoApp(); } catch { /* sin app */ } }
  else if (acc === 'bateria') { try { NATIVO.abrirBateria(); } catch { /* sin app */ } }
  else if (acc === 'subir-avisos') { try { NATIVO.enviarAhora(); toast('Subiendo avisos…'); } catch { /* sin app */ } }
  else if (acc === 'copiar-llave') { const c = nubeCfg(); if (c) { try { await navigator.clipboard.writeText(c.token); toast('Llave copiada: pégala en la app nueva'); } catch { alert('No pude copiarla. Abre la app nueva y crea una llave nueva en GitHub.'); } } }
  else if (acc === 'ver-cat') { ui.filtroCat = b.dataset.cat; ui.busca = ''; location.hash = '#movimientos'; }
  else if (acc === 'ejemplo') { cargarEjemplo(); render(); toast('Datos de ejemplo cargados'); }
  else if (acc === 'quitar-ejemplo') { db = dbVacia(); guardar(); render(); toast('Listo, empezaste de cero'); }
  else if (acc === 'leer-pegado') {
    const t = $('#pegado').value;
    procesarTexto(t);
  }
  else if (acc === 'cancelar-imp') { ui.preview = null; render(); }
  else if (acc === 'guardar-imp') guardarImportados();
  else if (acc === 'copiar-resumen') copiar(textoParaClaude(ui.mes));
  else if (acc === 'borrar-regla') {
    db.reglas.splice(Number(b.dataset.i), 1); guardar(); render();
  }
  else if (acc === 'exportar') exportar();
  else if (acc === 'borrar-todo') {
    if (confirm('Esto borra todos tus movimientos, topes y ajustes de este celular. No se puede deshacer. ¿Seguir?')) {
      db = dbVacia(); guardar(); render(); toast('Datos borrados');
    }
  }
  else if (acc === 'sugerir-topes') sugerirTopes();
  else if (acc === 'sincronizar') revisarNube(true);
  else if (acc === 'desconectar-nube') desconectarNube();
});

vista.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'busca') {
    ui.busca = t.value;
    const pos = t.selectionStart;
    render();
    const n = $('#busca'); n.focus(); n.setSelectionRange(pos, pos);
  }
  if (t.id === 'aj-ingreso' || t.dataset.pres !== undefined || t.dataset.cajita !== undefined) {
    const d = t.value.replace(/\D/g, '');
    t.value = d ? fmtN.format(Number(d)) : '';
  }
});

vista.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'filtroCat') { ui.filtroCat = t.value; render(); }
  else if (t.id === 'aj-ingreso') { db.ajustes.ingresoMensual = Number(t.value.replace(/\D/g, '')) || 0; guardar(); render(); toast('Ingreso guardado'); }
  else if (t.id === 'aj-meta') { db.ajustes.metaAhorro = Math.max(0, Math.min(80, Math.round(Number(t.value) || 0))); guardar(); render(); toast('Meta guardada'); }
  else if (t.dataset.pres !== undefined) { cat(t.dataset.pres).presupuesto = Number(t.value.replace(/\D/g, '')) || 0; guardar(); toast('Tope guardado'); }
  else if (t.dataset.tipo !== undefined) { cat(t.dataset.tipo).tipo = t.value; guardar(); }
  else if (t.dataset.cajita !== undefined) {
    const v = {}; v[t.dataset.cajita] = Number(t.value.replace(/\D/g, '')) || 0;
    fijarCajita(v); cajita().ultimoCuadre = Date.now(); guardar(); toast('Cajita guardada');
  }
  else if (t.id === 'aj-tasa') {
    const txt = String(t.value).trim().replace(/\s*%$/, '');
    const c = cajita();
    if (!/^\d{1,2}(?:[.,]\d{1,2})?$/.test(txt) || Number(txt.replace(',', '.')) > 40) {
      toast('Escribe la tasa como 9,35 (entre 0 y 40)');
      t.value = String(c ? c.tasa : TASA_CAJITA).replace('.', ',');
      return;
    }
    // Lo rendido hasta hoy queda con la tasa vieja; desde hoy cuenta la nueva.
    if (c) fijarCajita({}, true); else crearCajita();
    cajita().tasa = Number(txt.replace(',', '.')); guardar(); toast('Tasa guardada');
  }
  else if (t.dataset.imp !== undefined) {
    const x = ui.preview[Number(t.dataset.imp)];
    x.incluir = t.checked;
    if (!x.nota) x.desmarcada = !t.checked;
    if (x.nota === 'La desmarcaste antes') x.remarcada = t.checked;
    render();
  }
  else if (t.dataset.impcat !== undefined) {
    const x = ui.preview[Number(t.dataset.impcat)];
    if (t.value === 'ingreso') { x.tipo = 'ingreso'; x.cat = 'ingreso'; }
    else { x.tipo = 'gasto'; x.cat = t.value; x.cambiada = true; }
    render();
  }
  else if (t.id === 'archivo' && t.files[0]) leerArchivo(t.files[0]);
  else if (t.id === 'restaurar' && t.files[0]) restaurar(t.files[0]);
});

async function leerArchivo(archivo) {
  toast('Leyendo el extracto…');
  try {
    // Se reconoce por el contenido: algunos celulares no dicen bien de qué tipo es el archivo.
    const cabeza = new Uint8Array(await archivo.slice(0, 5).arrayBuffer());
    const esPdf = String.fromCharCode(...cabeza) === '%PDF-' || /\.pdf$/i.test(archivo.name);
    if (!esPdf) {
      const t = await archivo.text();
      if (/^\s*\{/.test(t) && /"movimientos"/.test(t)) { await restaurar(archivo); return; }
    }
    const texto = esPdf ? await pdfATexto(archivo) : await archivo.text();
    procesarTexto(texto);
  } catch (err) {
    console.error(err);
    const sinRed = /fetch|import|network|module/i.test(String(err && err.message));
    alert(sinRed
      ? 'No pude cargar el lector de PDF. Revisa que tengas internet e intenta de nuevo.'
      : 'No pude leer ese archivo. Si tiene clave, revisa que esté bien escrita. También puedes pegar el texto de los movimientos.');
    render();
  }
}

function procesarTexto(texto) {
  const filas = leerTexto(texto || '');
  if (!filas.length) {
    alert('No encontré movimientos en ese texto. Revisa que cada línea tenga fecha, descripción y valor.');
    return;
  }
  ui.preview = filas;
  render();
  window.scrollTo(0, 0);
}

function guardarImportados() {
  let n = 0;
  for (const x of ui.preview) {
    if (x.cambiada && x.tipo === 'gasto') recordar(clave(x.desc), x.cat);
    if (x.desmarcada && !x.incluir) recordar(clave(x.desc), 'ignorar');
    if (x.remarcada && x.incluir) db.reglas = db.reglas.filter(r => !(r.cat === 'ignorar' && r.patron === clave(x.desc)));
    if (x.ajusta && !x.incluir) { const m = db.movimientos.find(y => y.id === x.ajusta); if (m) ajustarCobro(m, x.monto); continue; }
    if (!x.incluir) continue;
    const nuevo = { id: nuevoId(), tipo: x.tipo, monto: x.monto, cat: x.tipo === 'gasto' ? x.cat : 'ingreso', desc: x.desc, fecha: x.fecha, origen: 'extracto', creado: Date.now() };
    if (x.retiro && x.tipo === 'gasto') { nuevo.retiro = true; nuevo.cat = 'efectivo'; }
    db.movimientos.push(nuevo);
    n++;
  }
  if (db.ejemplo) { db.movimientos = db.movimientos.filter(m => m.origen !== 'ejemplo'); db.ejemplo = false; }
  const ultimos = ui.preview.filter(x => x.incluir).map(x => x.fecha).sort();
  if (ultimos.length) ui.mes = mesDe(ultimos[ultimos.length - 1]);
  ui.preview = null;
  guardar();
  location.hash = '#inicio';
  render();
  toast(`${n} ${n === 1 ? 'movimiento guardado' : 'movimientos guardados'}`);
}

function sugerirTopes() {
  const ing = Number(db.ajustes.ingresoMensual) || 0;
  // Reparto pensado para un ingreso bajo: primero lo necesario, los gustos con tope corto.
  const reparto = { mercado: .18, transporte: .10, servicios: .07, salud: .04, otros: .06, comida: .07, domicilios: .04, salidas: .07, compras: .05, suscripciones: .02 };
  if (!confirm(`Voy a poner topes según tu ingreso de ${f(ing)}: ${Math.round(Object.values(reparto).reduce((a, b) => a + b, 0) * 100)} % repartido entre categorías y el resto queda para ahorro y arriendo o aportes en casa. Los puedes cambiar después. ¿Sigo?`)) return;
  for (const c of db.categorias) if (reparto[c.id] !== undefined) c.presupuesto = Math.round(ing * reparto[c.id] / 5000) * 5000;
  guardar(); render(); toast('Topes sugeridos guardados');
}

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    toast('Resumen copiado. Pégalo en tu chat con Claude.');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = texto; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('Resumen copiado'); } catch { alert(texto); }
    ta.remove();
  }
}

async function exportar() {
  const nombre = `mis-finanzas-copia-${hoy()}.json`;
  if (NATIVO) {
    let ok = false;
    try { ok = NATIVO.guardarArchivo(nombre, JSON.stringify(db, null, 2)); } catch { ok = false; }
    toast(ok ? `Copia guardada en Descargas: ${nombre}` : 'No pude guardar la copia');
    return;
  }
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
  const archivo = new File([blob], nombre, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
    try { await navigator.share({ files: [archivo], title: 'Copia de Mis finanzas' }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

async function restaurar(archivo) {
  try {
    const d = JSON.parse(await archivo.text());
    if (!d || d.version !== 1 || !Array.isArray(d.movimientos)) throw new Error('formato');
    if (!confirm(`La copia tiene ${d.movimientos.length} movimientos. Va a reemplazar lo que tienes ahora en este celular. ¿Seguir?`)) return;
    localStorage.setItem(KEY, JSON.stringify(d));
    db = cargar(); reglasCache = null; guardar(); render(); toast('Copia restaurada');
  } catch {
    alert('Ese archivo no es una copia de Mis finanzas.');
  }
}

/* ---------------- Arranque ---------------- */

irA(location.hash);
{
  const p = new URLSearchParams(location.search);
  const compartido = p.get('texto') || p.get('titulo');
  if (compartido) { history.replaceState(null, '', location.pathname + '#inicio'); ui.vista = 'inicio'; anotarFrase(compartido); }
}

avisarNativo();
revisarNube();
actualizarDolar();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') revisarNube();
  else if (tSubida) { clearTimeout(tSubida); tSubida = null; subirNube(); }
});
window.addEventListener('online', () => revisarNube());

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
