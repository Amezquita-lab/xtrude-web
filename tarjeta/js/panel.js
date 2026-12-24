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
    premio: ["Con premio", (c) => c.avance.disponibles.length > 0],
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
        const a = c.avance, cada = reglas.comprasPorPremio, llenos = a.sellos % cada;
        return el("li", {}, el("button", { className: "cliente", onclick: () => abrirCliente(c) },
            el("span", { className: "quien" }, el("strong", {}, c.nombre),
                el("small", {}, a.ultima ? `Última compra: ${fecha(a.ultima)}` : a.compras ? "Viene de la tarjeta física" : "Aún no compra")),
            a.disponibles.length
                ? el("span", { className: "insignia" }, a.disponibles.map((p) => p.texto).join(" + "))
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
    const [prev, f3] = campo("a-prev", "Compras que ya llevaba en su tarjeta física", { type: "number", inputMode: "numeric", min: 0, max: 200, step: 1, value: "0" });
    const usados = el("input", { type: "checkbox", id: "a-usados" });
    const filaUsados = el("label", { className: "check", hidden: true }, usados, "Ya usó los premios que había ganado");
    prev.addEventListener("input", () => { filaUsados.hidden = !(Number(prev.value) >= reglas.comprasPorPremio); });
    abrirHoja("Nuevo cliente", formulario("Crear tarjeta", [f1, f2, f3, filaUsados],
        () => ({ accion: "alta", nombre: nombre.value, whatsapp: tel.value, previas: prev.value || 0, premiosUsados: !filaUsados.hidden && usados.checked }),
        (c) => abrirCliente(c, "Tarjeta creada. Mándasela por WhatsApp.")));
    nombre.focus();
}

function mensajeAvance(c) {
    const a = c.avance, link = enlaceTarjeta(c);
    if (a.disponibles.length) return `¡Hola ${primerNombre(c)}! Gracias por comprar en XTRUDE. Tu próxima impresión 3D lleva ${a.disponibles[0].texto} de descuento, en compras de ${pesos(reglas.compraMinima)} o más. Tu tarjeta: ${link}`;
    if (!a.compras) return `¡Hola ${primerNombre(c)}! Esta es tu tarjeta de cliente XTRUDE. En tu compra ${reglas.comprasPorPremio} de impresión 3D tienes ${a.siguiente} de descuento: ${link}`;
    return `¡Hola ${primerNombre(c)}! Gracias por comprar en XTRUDE. Te ${a.faltan === 1 ? "falta" : "faltan"} ${compras(a.faltan)} y la siguiente lleva ${a.siguiente} de descuento en impresión 3D. Tu tarjeta: ${link}`;
}

function abrirCliente(c, aviso) {
    const a = c.avance;
    const [monto, fMonto] = campo("c-monto", "Total de la impresión 3D, sin descuento", { type: "number", inputMode: "decimal", min: "0.01", step: "0.01", required: true });
    const [nota, fNota] = campo("c-nota", "Nota (opcional)", { maxLength: 120, autocomplete: "off" });
    const cuenta = el("p", { className: "cuenta", hidden: true });
    let elegido = null;

    const recalcular = () => {
        const m = Number(monto.value);
        cuenta.hidden = !elegido || !(m > 0);
        if (cuenta.hidden) return;
        if (m < reglas.compraMinima) { cuenta.textContent = `Le faltan ${pesos(reglas.compraMinima - m)} para poder usar el premio.`; return; }
        const p = reglas.premios[(elegido.hito - 1) % reglas.premios.length];
        const d = Math.round(Math.min(p.tipo === "porcentaje" ? m * p.valor / 100 : p.valor, m) * 100) / 100;
        cuenta.replaceChildren("Descuento ", el("b", {}, pesos(d)), ". Cobra ", el("b", {}, pesos(Math.round((m - d) * 100) / 100)), ".");
    };
    monto.addEventListener("input", recalcular);

    const opciones = a.disponibles.length > 0 && el("fieldset", {}, el("legend", {}, "¿Usa un premio?"),
        ...[null, ...a.disponibles].map((p) => el("label", { className: "opcion" },
            el("input", { type: "radio", name: "premio", checked: p === null, onchange: () => { elegido = p; recalcular(); } }),
            p ? p.texto : "No, lo guarda")));

    const inactivo = FILTROS.inactivos[1](c);
    abrirHoja(c.nombre,
        el("p", { className: "sub" }, `${c.folio} · ${compras(a.compras)} · ${pesos(a.gastado)} pagados`),
        aviso && el("p", { className: "exito", role: "status" }, aviso),
        el("div", { className: "acciones" },
            el("a", { className: "boton claro", href: whats(c, inactivo && !aviso
                ? `¡Hola ${primerNombre(c)}! ¿Cómo quedó tu última impresión? Si traes otra pieza en mente, ${a.disponibles.length ? `tienes ${a.disponibles[0].texto} de descuento esperándote` : `te ${a.faltan === 1 ? "falta" : "faltan"} ${compras(a.faltan)} y la siguiente lleva ${a.siguiente} de descuento`}. Tu tarjeta: ${enlaceTarjeta(c)}`
                : mensajeAvance(c)), target: "_blank", rel: "noopener" }, inactivo && !aviso ? "Escribirle para que regrese" : "Enviar tarjeta por WhatsApp"),
            el("a", { className: "enlace", href: enlaceTarjeta(c), target: "_blank", rel: "noopener" }, "Ver su tarjeta")),
        el("h3", {}, "Registrar compra"),
        formulario("Guardar compra", [fMonto, opciones || "", cuenta, fNota],
            () => ({ accion: "compra", c: c.codigo, monto: monto.value, nota: nota.value, hito: elegido ? elegido.hito : 0 }),
            (n) => abrirCliente(n, elegido ? `Premio de ${elegido.texto} usado.` : n.avance.disponibles.length > a.disponibles.length
                ? `Compra guardada. Su próxima compra lleva ${n.avance.disponibles[n.avance.disponibles.length - 1].texto} de descuento.` : "Compra guardada.")),
        c.movimientos.length > 0 && el("h3", {}, "Últimos movimientos"),
        c.movimientos.length > 0 && el("ul", { className: "movs" }, ...c.movimientos.map((m) => filaMovimiento(m))));
}

function filaMovimiento(m) {
    const anulado = m.estado === "anulado";
    const que = m.tipo === "previas" ? `${compras(m.sellos)} de la tarjeta física` : pesos(m.pagado) + (m.descuento ? ` (descuento ${pesos(m.descuento)})` : "");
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
        el("span", {}, que, el("small", {}, fecha(m.fecha) + (m.nota && m.tipo !== "previas" ? " · " + m.nota : ""))),
        anulado ? el("small", {}, "Anulado") : btn);
}

if (MODO_PRUEBA || clave) entrar(); else pantallaEntrar();
