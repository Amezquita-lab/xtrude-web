// MODO DE PRUEBA: clientes inventados que viven solo en esta pestaña.
// Usa una copia de las reglas de tarjeta-servidor/Codigo.gs. Se ignora al configurar el servidor.
const servidorDePrueba = (() => {


// Aquí se cambian las reglas de la promoción.
var REGLAS = {
  comprasPorPremio: 5,
  // El descuento se aplica en la compra 5, 10 y 15, en este orden. Luego vuelve a empezar.
  // Si esa compra no llega al mínimo, el premio queda guardado para otra.
  premios: [
    { texto: '10%', tipo: 'porcentaje', valor: 10 },
    { texto: '15%', tipo: 'porcentaje', valor: 15 },
    { texto: '$200', tipo: 'monto', valor: 200 }
  ],
  // Compra mínima (en pesos) para poder usar un premio.
  compraMinima: 250,
  // ¿La compra donde se usa un premio también suma para el siguiente?
  compraConPremioSuma: true,
  // Días sin comprar para que un cliente aparezca en "Hace tiempo".
  diasInactivo: 60
};

function premioDe(hito) {
  return REGLAS.premios[(hito - 1) % REGLAS.premios.length];
}

/** Calcula el avance de un cliente a partir de sus movimientos. */
function calcular(movs) {
  var sellos = 0, usados = {}, gastado = 0, ultima = 0, compras = 0;
  movs.forEach(function (m) {
    if (m.estado === 'anulado') return;
    sellos += m.sellos;
    if (m.tipo === 'previas') {
      compras += m.sellos;
      for (var i = 1; i <= m.hito; i++) usados[i] = true;
      return;
    }
    compras++;
    gastado += m.pagado;
    if (m.hito) usados[m.hito] = true;
    if (m.fecha > ultima) ultima = m.fecha;
  });
  var cada = REGLAS.comprasPorPremio;
  var vuelta = cada * REGLAS.premios.length;
  // El premio se puede usar en la compra que completa el quinto sello (con 4 ya puestos).
  var ganados = Math.floor((sellos + 1) / cada);
  var disponibles = [];
  for (var h = 1; h <= ganados; h++) {
    if (!usados[h]) disponibles.push({ hito: h, texto: premioDe(h).texto });
  }
  var proximo = ganados + 1;
  while (usados[proximo]) proximo++;
  // Con la tarjeta llena se muestra completa hasta la siguiente compra.
  var enTarjeta = sellos === 0 ? 0 : ((sellos - 1) % vuelta) + 1;
  return {
    sellos: sellos,
    compras: compras,
    enTarjeta: enTarjeta,
    // Compras que faltan antes de la que lleva el siguiente descuento.
    faltan: proximo * cada - 1 - sellos,
    siguiente: premioDe(proximo).texto,
    disponibles: disponibles,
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
    avance: calcular(movs),
    movimientos: movs.slice(-6).reverse()
  };
}

/** Atiende lo que piden la tarjeta y el panel. `esDueno` = contraseña correcta. */
function atender(d, db, esDueno) {
  if (d.accion === 'tarjeta') {
    var t = buscarCliente(db, String(d.c || ''));
    var a = calcular(movimientosDe(db, t.codigo));
    // Lo que ve el cliente: nada de teléfono, montos ni apellidos.
    return {
      nombre: t.nombre.split(' ')[0], folio: t.folio, reglas: REGLAS,
      avance: { sellos: a.sellos, enTarjeta: a.enTarjeta, faltan: a.faltan, siguiente: a.siguiente, disponibles: a.disponibles }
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
    var previas = Number(d.previas || 0);
    if (previas !== Math.floor(previas) || previas < 0 || previas > 200) throw new Error('Revisa las compras que ya llevaba.');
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
        hito: d.premiosUsados ? Math.floor(previas / REGLAS.comprasPorPremio) : 0,
        nota: 'De la tarjeta física', estado: 'ok', op: ''
      });
    }
    return { cliente: fichaPanel(db, nuevo) };
  }

  if (d.accion === 'compra') {
    var c = buscarCliente(db, String(d.c || ''));
    var monto = Math.round(Number(d.monto) * 100) / 100;
    if (!(monto > 0) || monto > 1000000) throw new Error('Escribe el total de la compra.');
    var hito = Number(d.hito || 0), descuento = 0;
    if (hito) {
      var libre = calcular(movimientosDe(db, c.codigo)).disponibles.some(function (p) { return p.hito === hito; });
      if (!libre) throw new Error('Ese premio ya se usó o todavía no se gana.');
      if (monto < REGLAS.compraMinima) throw new Error('Para usar un premio la compra mínima es de $' + REGLAS.compraMinima + '.');
      descuento = descuentoDe(premioDe(hito), monto);
    }
    db.agregarMovimiento({
      id: db.nuevoId(), fecha: db.ahora(), codigo: c.codigo, nombre: c.nombre, tipo: hito ? 'premio' : 'compra',
      sellos: hito && !REGLAS.compraConPremioSuma ? 0 : 1,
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
[["Cliente Uno", 7, 5], ["Cliente Dos", 3, 82], ["Cliente Tres", 0, 0], ["Cliente Cuatro", 12, 20]].forEach(([nombre, n, dias], i) => {
    const codigo = "demo" + (i + 1);
    clientes.push({ codigo, folio: "XT-000" + (i + 1), nombre, whatsapp: "52000000000" + (i + 1), alta: hoy - 200 * DIA, op: "" });
    for (let k = 0; k < n; k++) {
        const monto = 120 + 35 * k;
        movs.push({ id: db.nuevoId(), fecha: hoy - (dias + (n - 1 - k) * 9) * DIA, codigo, nombre, tipo: "compra", sellos: 1,
            monto, descuento: 0, pagado: monto, hito: 0, nota: "", estado: "ok", op: "" });
    }
});
return async (d) => JSON.parse(JSON.stringify(atender(d, db, true)));
})();
