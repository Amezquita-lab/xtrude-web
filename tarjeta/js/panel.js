const app = document.getElementById("app");
const hoja = document.getElementById("hoja");
const DIA = 86400000;
let clave = "", reglas = null, clientes = [], filtro = "todos", busqueda = "";
try { clave = sessionStorage.getItem("xtrude-clave") || ""; } catch (e) { /* sin almacenamiento */ }

const pedirDueno = (datos) => pedir({ ...datos, clave });
const nuevaOp = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const fecha = (t) => new Date(t).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });
const enlaceTarjeta = (c) => new URL((location.protocol === "file:" ? "index.html" : "./") + "?c=" + encodeURIComponent(c.codigo), location.href).href;
const whats = (c, texto) => `https://wa.me/${c.whatsapp}?text=${encodeURIComponent(texto)}`;
const sinAcentos = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const primerNombre = (c) => c.nombre.split(" ")[0];
const dias = (c) => Math.floor((Date.now() - c.avance.ultima) / DIA);

const FILTROS = {
    todos: ["Todos", () => true],
    premio: ["Con premio", (c) => c.avance.premio],
    inactivos: ["Hace tiempo", (c) => c.avance.ultima > 0 && dias(c) >= reglas.diasInactivo],
    nunca: ["Sin compras", (c) => c.avance.compras === 0]
};

/* ---------- Entrada ---------- */
function pantallaEntrar(error) {
    const campo = el("input", { type: "password", id: "clave", autocomplete: "current-password", required: true });
    app.replaceChildren(el("form", {
        className: "entrar",
        onsubmit: (ev) => { ev.preventDefault(); clave = campo.value; entrar(ev.submitter); }
    },
        el("img", { src: "img/logo.webp", alt: "XTRUDE", width: 480, height: 118 }),
        el("h1", {}, "Panel de tarjetas"),
        el("label", { htmlFor: "clave" }, "Contraseña"),
        campo,
        error && el("p", { className: "error", role: "alert" }, error),
        el("button", { className: "boton" }, "Entrar")));
    campo.focus();
}

async function entrar(btn) {
    if (btn) { btn.disabled = true; btn.textContent = "Entrando…"; }
    else app.replaceChildren(el("p", { className: "cargando" }, "Cargando clientes…"));
    try {
        const d = await pedirDueno({ accion: "panel" });
        if (d.reglas.version !== 3) throw new Error("El código de Google es de una versión anterior. Pega el Codigo.gs nuevo y publica una Nueva versión.");
        reglas = d.reglas;
        clientes = d.clientes;
        try { sessionStorage.setItem("xtrude-clave", clave); } catch (e) { /* sin almacenamiento */ }
        pantallaClientes();
    } catch (e) {
        try { sessionStorage.removeItem("xtrude-clave"); } catch (x) { /* sin almacenamiento */ }
        pantallaEntrar(e.message);
    }
}

/* ---------- Lista ---------- */
let lista, chips;
function pantallaClientes() {
    lista = el("ul", { className: "clientes" });
    chips = el("div", { className: "filtros", role: "group", "aria-label": "Filtrar clientes" });
    app.replaceChildren(...[
        MODO_PRUEBA && el("p", { className: "aviso-prueba" }, "Modo de prueba: clientes inventados, nada se guarda"),
        el("header", { className: "barra" },
            el("h1", {}, "Clientes"),
            el("button", { className: "boton chico", onclick: abrirAlta }, "Nuevo cliente")),
        el("input", {
            type: "search", className: "buscar", placeholder: "Nombre, WhatsApp o folio", "aria-label": "Buscar cliente",
            value: busqueda, oninput: (ev) => { busqueda = ev.target.value; pintarLista(); }
        }),
        chips, lista
    ].filter(Boolean));
    pintarLista();
}

function pintarLista() {
    chips.replaceChildren(...Object.entries(FILTROS).map(([k, [texto, prueba]]) =>
        el("button", { className: "chip", "aria-pressed": String(k === filtro), onclick: () => { filtro = k; pintarLista(); } },
            texto, el("b", {}, String(clientes.filter(prueba).length)))));

    const q = sinAcentos(busqueda.trim()), num = q.replace(/\D/g, "");
    const visibles = clientes.filter(FILTROS[filtro][1])
        .filter((c) => !q || sinAcentos(c.nombre + " " + c.folio).includes(q) || (num.length >= 4 && c.whatsapp.includes(num)))
        .sort((a, b) => (b.avance.ultima || b.alta) - (a.avance.ultima || a.alta));

    lista.replaceChildren(...visibles.map((c) => {
        const a = c.avance, cada = reglas.sellosPorPremio, llenos = a.sellos % cada;
        return el("li", {}, el("button", { className: "cliente", onclick: () => abrirCliente(c) },
            el("span", { className: "quien" }, el("strong", {}, c.nombre),
                el("small", {}, a.ultima ? `Última compra: ${fecha(a.ultima)}` : a.compras ? "Viene de la tarjeta física" : "Aún no compra")),
            a.premio
                ? el("span", { className: "insignia" }, a.premio.texto)
                : el("span", { className: "mini", "aria-label": `${llenos} de ${cada}` },
                    ...Array.from({ length: cada }, (_, i) => el("i", { className: i < llenos ? "si" : "" })))));
    }));
    if (!visibles.length) {
        lista.append(el("li", { className: "nada" }, clientes.length ? "Ningún cliente coincide." : "Todavía no hay clientes. Registra al primero con «Nuevo cliente»."));
    }
}

function guardarLocal(c) {
    const i = clientes.findIndex((x) => x.codigo === c.codigo);
    if (i < 0) clientes.push(c); else clientes[i] = c;
    pintarLista();
}

/* ---------- Hoja inferior ---------- */
function abrirHoja(titulo, ...contenido) {
    hoja.replaceChildren(...[el("header", {}, el("h2", { id: "hoja-titulo" }, titulo),
        el("button", { className: "cerrar", "aria-label": "Cerrar", onclick: () => hoja.close() }, "×")), ...contenido].filter(Boolean));
    if (!hoja.open) hoja.showModal();
    hoja.scrollTop = 0;
}
hoja.addEventListener("click", (e) => { if (e.target === hoja) hoja.close(); });

function campo(id, etiqueta, props) {
    const input = el("input", { id, ...props });
    return [input, el("div", { className: "campo" }, el("label", { htmlFor: id }, etiqueta), input)];
}

// Manda un formulario una sola vez: el botón se bloquea y los reintentos usan la misma op.
function formulario(textoBoton, hijos, datos, listo) {
    const op = nuevaOp(), error = el("p", { className: "error", role: "alert", hidden: true });
    const btn = el("button", { className: "boton" }, textoBoton);
    return el("form", {
        onsubmit: async (ev) => {
            ev.preventDefault();
            const texto = btn.textContent;
            btn.disabled = true; btn.textContent = "Guardando…"; error.hidden = true;
            try {
                const r = await pedirDueno({ ...datos(), op });
                guardarLocal(r.cliente);
                listo(r.cliente);
            } catch (e) {
                error.textContent = e.message; error.hidden = false;
                btn.disabled = false; btn.textContent = texto;
            }
        }
    }, ...hijos, error, btn);
}

function abrirAlta() {
    const [nombre, f1] = campo("a-nombre", "Nombre", { required: true, maxLength: 60, autocomplete: "off" });
    const [tel, f2] = campo("a-tel", "WhatsApp (10 dígitos)", { type: "tel", inputMode: "tel", required: true, autocomplete: "off" });
    const [prev, f3] = campo("a-prev", "Sellos que ya trae en su tarjeta física", { type: "number", inputMode: "numeric", min: 0, max: 15, step: 1, value: "0" });
    abrirHoja("Nuevo cliente", formulario("Crear tarjeta", [f1, f2, f3],
        () => ({ accion: "alta", nombre: nombre.value, whatsapp: tel.value, previas: prev.value || 0 }),
        (c) => abrirCliente(c, "Tarjeta creada. Mándasela por WhatsApp.")));
    nombre.focus();
}

const avisoPrivacidad = `Guardamos tu nombre, WhatsApp y compras para llevar tu tarjeta. Aviso de privacidad: ${new URL("../privacidad.html", location.href).href}`;
const faltanSellos = (a) => a.faltan === 1 ? "Te falta 1 sello" : `Te faltan ${a.faltan} sellos`;

function mensajeAvance(c) {
    const a = c.avance, link = enlaceTarjeta(c);
    const hola = `¡Hola ${primerNombre(c)}!`;
    if (a.premio) return `${hola} Gracias por comprar en XTRUDE. Tu siguiente impresión 3D de ${pesos(reglas.compraMinima)} o más lleva ${a.premio.texto} de descuento. Tu tarjeta: ${link}\n\n${avisoPrivacidad}`;
    if (!a.compras) return `${hola} Esta es tu tarjeta XTRUDE Rewards. Ganas un sello por cada impresión 3D de ${pesos(reglas.compraMinima)} o más, y con ${reglas.sellosPorPremio} sellos tienes ${a.siguiente} de descuento en la siguiente: ${link}\n\n${avisoPrivacidad}`;
    return `${hola} Gracias por comprar en XTRUDE. ${faltanSellos(a)} para ganar ${a.siguiente} de descuento. Tu tarjeta: ${link}\n\n${avisoPrivacidad}`;
}

function abrirCliente(c, aviso) {
    const a = c.avance;
    const [monto, fMonto] = campo("c-monto", "Total de la impresión 3D", { type: "number", inputMode: "decimal", min: "0.01", step: "0.01", required: true });
    fMonto.append(el("small", {}, "Sin contar diseño, envío, urgencia ni materiales especiales."));
    const [nota, fNota] = campo("c-nota", "Nota (opcional)", { maxLength: 120, autocomplete: "off" });
    const cuenta = el("p", { className: "cuenta", role: "status" });
    const alcanza = () => Number(monto.value) >= reglas.compraMinima;

    // El descuento no se elige: si hay uno pendiente, se aplica en esta compra.
    const recalcular = () => {
        const m = Number(monto.value), min = pesos(reglas.compraMinima);
        cuenta.hidden = !a.premio && !(m > 0);
        if (!(m > 0)) {
            if (a.premio) cuenta.replaceChildren("Esta compra lleva ", el("b", {}, a.premio.texto), " de descuento.");
        } else if (!alcanza()) {
            cuenta.textContent = `Es menor a ${min}: no gana sello${a.premio ? ` ni lleva descuento. El ${a.premio.texto} sigue pendiente` : ""}. Cobra ${pesos(m)}.`;
        } else if (a.premio) {
            const p = reglas.premios[a.premio.hito - 1];
            const d = Math.round(Math.min(p.tipo === "porcentaje" ? m * p.valor / 100 : p.valor, m) * 100) / 100;
            cuenta.replaceChildren(`Descuento de ${p.texto}: ${pesos(d)}. Cobra `, el("b", {}, pesos(Math.round((m - d) * 100) / 100)), ". Gana 1 sello.");
        } else {
            cuenta.textContent = `Cobra ${pesos(m)}. Gana 1 sello.`;
        }
    };
    monto.addEventListener("input", recalcular);
    recalcular();

    const inactivo = FILTROS.inactivos[1](c);
    abrirHoja(c.nombre,
        el("p", { className: "sub" }, `${c.folio} · ${a.sellos} de ${reglas.sellosPorPremio * reglas.premios.length} sellos · ${compras(a.compras)}, ${pesos(a.gastado)}` + (a.vence ? ` · vence ${fecha(a.vence)}` : "")),
        aviso && el("p", { className: "exito", role: "status" }, aviso),
        el("div", { className: "acciones" },
            el("a", { className: "boton claro", href: whats(c, inactivo && !aviso
                ? `¡Hola ${primerNombre(c)}! ¿Cómo quedó tu última impresión? Si traes otra pieza en mente, ${a.premio ? `tu siguiente compra de ${pesos(reglas.compraMinima)} o más lleva ${a.premio.texto} de descuento` : `${faltanSellos(a).toLowerCase()} para ganar ${a.siguiente} de descuento`}. Tu tarjeta: ${enlaceTarjeta(c)}\n\nSi ya no quieres recibir estos mensajes, responde BAJA.`
                : mensajeAvance(c)), target: "_blank", rel: "noopener" }, inactivo && !aviso ? "Escribirle para que regrese" : "Enviar tarjeta por WhatsApp"),
            el("a", { className: "enlace", href: enlaceTarjeta(c), target: "_blank", rel: "noopener" }, "Ver su tarjeta")),
        el("h3", {}, "Registrar compra"),
        formulario("Guardar compra", [fMonto, cuenta, fNota],
            () => ({ accion: "compra", c: c.codigo, monto: monto.value, nota: nota.value, hito: a.premio && alcanza() ? a.premio.hito : 0 }),
            (n) => {
                const m = n.movimientos[0];
                abrirCliente(n, `Compra guardada. Cobra ${pesos(m.pagado)}` + (m.descuento ? ` (ya con ${pesos(m.descuento)} de descuento).` : ".")
                    + (!m.sellos ? " No ganó sello." : n.avance.premio ? ` Su siguiente compra lleva ${n.avance.premio.texto} de descuento.` : ""));
            }),
        c.movimientos.length > 0 && el("h3", {}, "Últimos movimientos"),
        c.movimientos.length > 0 && el("ul", { className: "movs" }, ...c.movimientos.map((m) => filaMovimiento(m))));
}

function filaMovimiento(m) {
    const anulado = m.estado === "anulado";
    const que = m.tipo === "previas" ? `${m.sellos} ${m.sellos === 1 ? "sello" : "sellos"} de la tarjeta física` : pesos(m.pagado) + (m.descuento ? ` (descuento ${pesos(m.descuento)})` : "");
    const btn = el("button", { className: "enlace", type: "button" }, "Anular");
    let seguro = false;
    btn.addEventListener("click", async () => {
        if (!seguro) { seguro = true; btn.textContent = "¿Seguro? Anular"; btn.classList.add("peligro"); return; }
        btn.disabled = true;
        try {
            const r = await pedirDueno({ accion: "anular", id: m.id });
            guardarLocal(r.cliente);
            abrirCliente(r.cliente, "Movimiento anulado.");
        } catch (e) { btn.disabled = false; btn.textContent = e.message; }
    });
    return el("li", { className: anulado ? "anulado" : "" },
        el("span", {}, que, el("small", {}, fecha(m.fecha) + (m.sellos ? "" : " · sin sello") + (m.nota && m.tipo !== "previas" ? " · " + m.nota : ""))),
        anulado ? el("small", {}, "Anulado") : btn);
}

if (MODO_PRUEBA || clave) entrar(); else pantallaEntrar();
