// MODO DE PRUEBA: clientes inventados que viven solo en esta pestaña.
// Usa una copia de las reglas de tarjeta-servidor/Codigo.gs. Se ignora al configurar el servidor.
const servidorDePrueba = (() => {


// Aquí se cambian las reglas de XTRUDE Rewards (iguales a las de la tarjeta física).
var REGLAS = {
  version: 3,
  sellosPorPremio: 5,
  // Con 5, 10 y 15 sellos: descuento en la SIGUIENTE compra. Luego empieza una tarjeta nueva.
  premios: [
    { texto: '5%', tipo: 'porcentaje', valor: 5 },
    { texto: '10%', tipo: 'porcentaje', valor: 10 },
    { texto: '$200', tipo: 'monto', valor: 200 }
  ],
  // Compra mínima (en pesos) para ganar un sello y para que se aplique el descuento.
  compraMinima: 250,
  // La tarjeta vence a los 12 meses del primer sello.
  mesesVigencia: 12,
  // Días sin comprar para que un cliente aparezca en "Hace tiempo".
  diasInactivo: 60
};

function venceEl(inicio) {
  var f = new Date(inicio);
  f.setMonth(f.getMonth() + REGLAS.mesesVigencia);
  return f.getTime();
}

/** Calcula cómo va la tarjeta de un cliente a partir de sus movimientos. */
function calcular(movs, ahora) {
  var cada = REGLAS.sellosPorPremio, tope = cada * REGLAS.premios.length;
  var sellos = 0, inicio = 0, usados = {}, compras = 0, gastado = 0, ultima = 0;
  function nueva() { sellos = 0; inicio = 0; usados = {}; }

  movs.forEach(function (m) {
    if (m.estado === 'anulado') return;
    if (inicio && m.fecha >= venceEl(inicio)) nueva();
    if (m.hito && m.tipo === 'premio') usados[m.hito] = true;
    // La compra que sigue al sello 15 usa el último premio y estrena tarjeta.
    if (m.sellos && sellos >= tope) nueva();
    if (m.sellos && !sellos) inicio = m.fecha;
    sellos += m.sellos;
    if (m.tipo === 'previas') { compras += m.sellos; return; }
    compras++;
    gastado += m.pagado;
    if (m.fecha > ultima) ultima = m.fecha;
  });
  if (inicio && ahora >= venceEl(inicio)) nueva();

  // Nunca hay más de un premio pendiente: se aplica en la siguiente compra.
  var hito = sellos && sellos % cada === 0 ? sellos / cada : 0;
  if (usados[hito]) hito = 0;
  return {
    sellos: sellos,
    premio: hito ? { hito: hito, texto: REGLAS.premios[hito - 1].texto } : null,
    faltan: cada - sellos % cada,
    siguiente: REGLAS.premios[Math.floor(sellos / cada) % REGLAS.premios.length].texto,
    vence: inicio ? venceEl(inicio) : 0,
    compras: compras,
    gastado: Math.round(gastado * 100) / 100,
    ultima: ultima
  };
}

function descuentoDe(premio, monto) {
  var d = premio.tipo === 'porcentaje' ? monto * premio.valor / 100 : premio.valor;
  return Math.round(Math.min(d, monto) * 100) / 100;
}

function limpiar(texto, largo) {
  // Un texto que empieza con = + - @ podría ejecutarse como fórmula en la hoja.
  return String(texto || '').replace(/[\u0000-\u001f]/g, ' ').trim().replace(/^[=+\-@]+/, '').slice(0, largo);
}

function normalizarTelefono(t) {
  var n = String(t || '').replace(/\D/g, '');
  if (n.length === 13 && n.indexOf('521') === 0) n = '52' + n.slice(3);
  if (n.length === 10) n = '52' + n;
  if (n.length < 11 || n.length > 15) throw new Error('Revisa el WhatsApp: deben ser 10 dígitos.');
  return n;
}

function buscarCliente(db, codigo) {
  var c = db.clientes().filter(function (x) { return x.codigo === codigo; })[0];
  if (!c) throw new Error('No encontramos esta tarjeta.');
  return c;
}

function movimientosDe(db, codigo) {
  return db.movimientos().filter(function (m) { return m.codigo === codigo; });
}

function fichaPanel(db, c) {
  var movs = movimientosDe(db, c.codigo);
  return {
    codigo: c.codigo, folio: c.folio, nombre: c.nombre, whatsapp: c.whatsapp, alta: c.alta,
    avance: calcular(movs, db.ahora()),
    movimientos: movs.slice(-6).reverse()
  };
}

/** Atiende lo que piden la tarjeta y el panel. `esDueno` = contraseña correcta. */
function atender(d, db, esDueno) {
  if (d.accion === 'tarjeta') {
    var t = buscarCliente(db, String(d.c || ''));
    var a = calcular(movimientosDe(db, t.codigo), db.ahora());
    // Lo que ve el cliente: nada de teléfono, montos ni apellidos.
    return {
      nombre: t.nombre.split(' ')[0], folio: t.folio, reglas: REGLAS,
      avance: { sellos: a.sellos, premio: a.premio, faltan: a.faltan, siguiente: a.siguiente, vence: a.vence }
    };
  }

  if (!esDueno) throw new Error('Contraseña incorrecta.');

  if (d.accion === 'panel') {
    return { reglas: REGLAS, clientes: db.clientes().map(function (c) { return fichaPanel(db, c); }) };
  }

  // Si el celular reintenta por mala señal, no se registra dos veces.
  if (d.op) {
    var repetido = db.movimientos().filter(function (m) { return m.op === d.op; })[0] ||
                   db.clientes().filter(function (c) { return c.op === d.op; })[0];
    if (repetido) return { cliente: fichaPanel(db, buscarCliente(db, repetido.codigo)) };
  }

  if (d.accion === 'alta') {
    var nombre = limpiar(d.nombre, 60);
    if (!nombre) throw new Error('Escribe el nombre del cliente.');
    var tel = normalizarTelefono(d.whatsapp);
    var ya = db.clientes().filter(function (c) { return c.whatsapp === tel; })[0];
    if (ya) throw new Error('Ese WhatsApp ya tiene tarjeta: ' + ya.nombre + ' (' + ya.folio + ').');
    var previas = Number(d.previas || 0), tope = REGLAS.sellosPorPremio * REGLAS.premios.length;
    if (previas !== Math.floor(previas) || previas < 0 || previas > tope) throw new Error('Los sellos de la tarjeta física van de 0 a ' + tope + '.');
    var numero = db.clientes().reduce(function (max, c) {
      return Math.max(max, Number(String(c.folio).replace(/\D/g, '')) || 0);
    }, 0) + 1;
    var nuevo = {
      codigo: db.nuevoId(), folio: 'XT-' + ('000' + numero).slice(-Math.max(4, String(numero).length)),
      nombre: nombre, whatsapp: tel, alta: db.ahora(), op: String(d.op || '')
    };
    db.agregarCliente(nuevo);
    if (previas) {
      db.agregarMovimiento({
        id: db.nuevoId(), fecha: db.ahora(), codigo: nuevo.codigo, nombre: nombre, tipo: 'previas', sellos: previas,
        monto: 0, descuento: 0, pagado: 0,
        hito: 0,
        nota: 'De la tarjeta física', estado: 'ok', op: ''
      });
    }
    return { cliente: fichaPanel(db, nuevo) };
  }

  if (d.accion === 'compra') {
    var c = buscarCliente(db, String(d.c || ''));
    var monto = Math.round(Number(d.monto) * 100) / 100;
    if (!(monto > 0) || monto > 1000000) throw new Error('Escribe el total de la compra.');
    // Con menos del mínimo no hay sello ni descuento; el premio espera a la siguiente compra que sí llegue.
    var cuenta = monto >= REGLAS.compraMinima;
    var premio = cuenta ? calcular(movimientosDe(db, c.codigo), db.ahora()).premio : null;
    var hito = premio ? premio.hito : 0;
    // El panel dice qué descuento mostró. Si alguien más registró otra compra mientras, se avisa antes de cobrar mal.
    if (Number(d.hito || 0) !== hito) throw new Error('Esta tarjeta cambió desde otro dispositivo. Recarga el panel y vuelve a registrar la compra.');
    var descuento = hito ? descuentoDe(REGLAS.premios[hito - 1], monto) : 0;
    db.agregarMovimiento({
      id: db.nuevoId(), fecha: db.ahora(), codigo: c.codigo, nombre: c.nombre, tipo: hito ? 'premio' : 'compra',
      sellos: cuenta ? 1 : 0,
      monto: monto, descuento: descuento, pagado: Math.round((monto - descuento) * 100) / 100, hito: hito,
      nota: limpiar(d.nota, 120), estado: 'ok', op: String(d.op || '')
    });
    return { cliente: fichaPanel(db, c) };
  }

  if (d.accion === 'anular') {
    var m = db.movimientos().filter(function (x) { return x.id === d.id; })[0];
    if (!m) throw new Error('No encontramos ese movimiento.');
    db.anularMovimiento(m.id);
    return { cliente: fichaPanel(db, buscarCliente(db, m.codigo)) };
  }

  throw new Error('Acción desconocida.');
}

const DIA = 86400000, hoy = Date.now();
let sig = 0;
const clientes = [], movs = [];
const db = {
    clientes: () => clientes,
    movimientos: () => movs,
    ahora: () => Date.now(),
    nuevoId: () => "prueba" + (++sig),
    agregarCliente: (c) => clientes.push(c),
    agregarMovimiento: (m) => movs.push(m),
    anularMovimiento: (id) => movs.forEach((m) => { if (m.id === id) m.estado = "anulado"; })
};
[["Cliente Uno", 5, 5], ["Cliente Dos", 3, 82], ["Cliente Tres", 0, 0], ["Cliente Cuatro", 15, 20]].forEach(([nombre, n, dias], i) => {
    const codigo = "demo" + (i + 1);
    clientes.push({ codigo, folio: "XT-000" + (i + 1), nombre, whatsapp: "52000000000" + (i + 1), alta: hoy - 200 * DIA, op: "" });
    for (let k = 0; k < n; k++) {
        const monto = 260 + 35 * k;
        movs.push({ id: db.nuevoId(), fecha: hoy - (dias + (n - 1 - k) * 9) * DIA, codigo, nombre, tipo: "compra", sellos: 1,
            monto, descuento: 0, pagado: monto, hito: 0, nota: "", estado: "ok", op: "" });
    }
});
return async (d) => JSON.parse(JSON.stringify(atender(d, db, true)));
})();
