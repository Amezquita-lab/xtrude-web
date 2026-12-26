const WHATSAPP = "525661327861";
const $ = (id) => document.getElementById(id);
const pesos = (n) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(n).replace(".00", "");

function el(etiqueta, props = {}, ...hijos) {
    const n = document.createElement(etiqueta);
    for (const [k, v] of Object.entries(props)) {
        if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
        else if (k in n) n[k] = v;
        else n.setAttribute(k, v);
    }
    n.append(...hijos.filter(Boolean));
    return n;
}

// "10K", "10 kΩ" y "10 k ohm" se buscan igual; "0.1uF" y "0.1 µF" también.
function normal(t) {
    return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
        .replace(/[µμ]/g, "u").replace(/ohms?\b|[ωΩ]/g, "").replace(/(\d)\s+(k|m|uf|v|cm|mm)(?![a-z])/g, "$1$2").replace(/\s+/g, " ").trim();
}

/* ---------- Lista del cliente ---------- */
const productos = new Map();
let lista = {};
try { lista = JSON.parse(localStorage.getItem("xtrude-lista")) || {}; } catch (e) { /* sin almacenamiento */ }

function guardar() {
    try { localStorage.setItem("xtrude-lista", JSON.stringify(lista)); } catch (e) { /* sin almacenamiento */ }
    pintarCantidades();
}

function poner(clave, cantidad) {
    const n = Math.min(999, Math.max(0, Math.floor(cantidad) || 0));
    if (n) lista[clave] = n; else delete lista[clave];
    guardar();
}

/* ---------- Catálogo ---------- */
// Las categorías conservan su nombre corto para que la portada pueda enlazarlas.
const ANCLAS = { "Diodos y LEDs": "diodos", "Circuitos integrados": "integrados", "Protoboards y cables": "cables" };
const ancla = (nombre) => ANCLAS[nombre] || normal(nombre).replace(/[^a-z0-9]+/g, "-");
let secciones = [];

function pintarCatalogo(catalogo) {
productos.clear();
$("catalogo").replaceChildren();
$("indice").replaceChildren();
secciones = catalogo.map((cat) => {
    const grupos = cat.grupos.map((g) => {
        const botones = g.items.map((item) => {
            const nombre = item.nombre || item, precio = item.nombre ? item.precio : g.precio;
            const clave = `${g.producto} ${nombre}`, agotado = g.agotados.includes(nombre);
            const cuenta = el("b", { hidden: true });
            const boton = el("button", {
                type: "button", className: "pieza", disabled: agotado,
                onclick: () => { poner(clave, (lista[clave] || 0) + 1); avisar(`${clave}: ${lista[clave]} en tu lista`); }
            }, nombre, item.nombre && el("small", { className: "propio" }, pesos(precio)), agotado ? el("small", {}, "Agotado") : cuenta);
            const p = { clave, precio, promos: g.promos, grupoPromo: g.promo || g.nombre, agotado, boton, cuenta, nombre, texto: " " + normal(`${nombre} ${g.producto} ${g.nombre} ${cat.nombre}`) };
            productos.set(clave, p);
            return p;
        });
        const propios = g.items.every((i) => i.nombre);
        const promo = g.promos && el("p", { className: "promo" }, "Promo: " + g.promos.map(([n, total]) => `${n} por ${pesos(total)}`).join(" · "));
        const precio = el("span", { className: "precio" }, propios ? "" : g.precio === null ? "Precio por confirmar" : `${pesos(g.precio)} c/u`);
        const piezas = el("div", { className: "piezas" }, ...botones.map((b) => b.boton));
        const nodo = g.plegado
            ? el("details", { className: "grupo" }, el("summary", {}, el("span", {}, g.nombre, el("small", {}, g.plegado)), precio), promo, piezas)
            : el("div", { className: "grupo" }, el("div", { className: "titulo" }, g.nombre ? el("h3", {}, g.nombre) : el("span"), precio), promo, piezas);
        return { nodo, botones, plegado: Boolean(g.plegado) };
    });
    const id = ancla(cat.nombre);
    const nodo = el("section", { id }, el("h2", {}, cat.nombre), ...grupos.map((g) => g.nodo));
    $("catalogo").append(nodo);
    $("indice").append(el("a", { href: "#" + id }, cat.nombre));
    return { nodo, grupos };
});
filtrar();
pintarCantidades();
}

$("buscar").addEventListener("input", filtrar);

function filtrar() {
    const palabras = normal($("buscar").value).split(" ").filter(Boolean);
    let total = 0;
    for (const s of secciones) {
        let enSeccion = 0;
        for (const g of s.grupos) {
            let enGrupo = 0;
            for (const b of g.botones) {
                const si = palabras.every((p) => b.texto.includes(" " + p) || (/[a-z]\d|\d{3}/.test(p) && b.texto.includes(p)));
                b.boton.hidden = !si;
                if (si) enGrupo++;
            }
            g.nodo.hidden = !enGrupo;
            if (g.plegado) g.nodo.open = palabras.length > 0 && enGrupo > 0;
            enSeccion += enGrupo;
        }
        s.nodo.hidden = !enSeccion;
        total += enSeccion;
    }
    $("indice").hidden = palabras.length > 0;
    $("vacio").hidden = total > 0;
    if (!total) {
        const q = $("buscar").value.trim();
        $("vacio").replaceChildren(`No tenemos “${q}” en la lista. `, el("a", {
            href: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola, busco este componente: ${q}. ¿Lo pueden conseguir?`)}`, target: "_blank", rel: "noopener"
        }, "Pregúntanos por WhatsApp"));
    }
}

/* ---------- Ventana de la lista ---------- */
const enLista = () => Object.entries(lista).filter(([k]) => productos.has(k) && !productos.get(k).agotado).map(([k, n]) => ({ ...productos.get(k), n }));

// Precio más bajo para n piezas, combinando paquetes y piezas sueltas (en centavos).
function mejorPrecio(n, unidad, promos) {
    const costo = [0];
    for (let i = 1; i <= n; i++) {
        costo[i] = costo[i - 1] + Math.round(unidad * 100);
        for (const [piezas, precio] of promos) {
            if (i >= piezas) costo[i] = Math.min(costo[i], costo[i - piezas] + Math.round(precio * 100));
        }
    }
    return costo[n] / 100;
}

function ahorroPromos(actual) {
    const grupos = new Map();
    for (const p of actual) {
        if (!p.promos) continue;
        const g = grupos.get(p.grupoPromo) || { n: 0, precio: p.precio, promos: p.promos };
        g.n += p.n;
        grupos.set(p.grupoPromo, g);
    }
    let ahorro = 0;
    for (const g of grupos.values()) ahorro += g.n * g.precio - mejorPrecio(g.n, g.precio, g.promos);
    return Math.round(ahorro * 100) / 100;
}

function pintarCantidades() {
    const actual = enLista(), piezas = actual.reduce((t, p) => t + p.n, 0);
    for (const p of productos.values()) {
        const n = p.agotado ? 0 : lista[p.clave] || 0;
        p.cuenta.hidden = !n;
        p.cuenta.textContent = n;
        p.boton.classList.toggle("elegida", n > 0);
    }
    const normalSinPromo = actual.reduce((t, p) => t + (p.precio || 0) * p.n, 0);
    const ahorro = ahorroPromos(actual), conocido = normalSinPromo - ahorro;
    const faltan = actual.some((p) => p.precio === null);
    $("ver-lista").hidden = !piezas;
    $("ver-lista").textContent = `Ver mi lista (${piezas === 1 ? "1 pieza" : piezas + " piezas"})`;
    const total = !conocido ? "Total por confirmar" : faltan ? `Total: ${pesos(conocido)} más lo que está por cotizar` : `Total: ${pesos(conocido)}`;
    $("ahorro").hidden = !ahorro;
    $("ahorro").textContent = `Promo aplicada: −${pesos(ahorro)}`;
    $("total").textContent = total;
    const renglon = (p) => `- ${p.n} x ${p.clave}${p.precio === null ? " (precio por confirmar)" : ` = ${pesos(p.precio * p.n)}`}`;
    $("enviar").href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola, quiero estos componentes de la página:\n${actual.map(renglon).join("\n")}${ahorro ? `\nPromo: -${pesos(ahorro)}` : ""}\n${total}`)}`;
    if (!piezas && $("lista").open) $("lista").close();
}

function pintarRenglones() {
    $("renglones").replaceChildren(...enLista().map((p) => {
        const sub = el("small");
        const campo = el("input", { type: "number", inputMode: "numeric", min: 0, max: 999, value: p.n, "aria-label": `Cantidad de ${p.clave}` });
        const cambiar = (n, borrar) => {
            poner(p.clave, n);
            if (!lista[p.clave] && borrar) { pintarRenglones(); return; }
            if (borrar) campo.value = lista[p.clave];
            sub.textContent = p.precio === null ? "Precio por confirmar" : pesos(p.precio * (lista[p.clave] || 0));
        };
        campo.addEventListener("input", () => { if (Number(campo.value) > 0) cambiar(campo.value, false); });
        campo.addEventListener("change", () => cambiar(campo.value, true));
        sub.textContent = p.precio === null ? "Precio por confirmar" : pesos(p.precio * p.n);
        return el("li", {}, el("span", {}, p.clave, sub),
            el("div", { className: "cantidad" },
                el("button", { type: "button", "aria-label": `Quitar uno de ${p.clave}`, onclick: () => cambiar((lista[p.clave] || 0) - 1, true) }, "−"),
                campo,
                el("button", { type: "button", "aria-label": `Agregar uno de ${p.clave}`, onclick: () => cambiar((lista[p.clave] || 0) + 1, true) }, "+")));
    }));
}

$("ver-lista").addEventListener("click", () => { pintarRenglones(); $("lista").showModal(); });
$("cerrar").addEventListener("click", () => $("lista").close());
$("lista").addEventListener("click", (e) => { if (e.target === $("lista")) $("lista").close(); });
$("vaciar").addEventListener("click", () => { lista = {}; guardar(); });

function avisar(texto) { $("aviso").textContent = texto; }

function irADestino() {
    const destino = location.hash && document.getElementById(location.hash.slice(1));
    if (destino) destino.scrollIntoView({ behavior: "instant" });
}

// Primero la última lista guardada, para que abra al instante; luego la del inventario.
pintarCatalogo(CATALOGO);
irADestino();

async function actualizar() {
    if (!INVENTARIO) return;
    try {
        const r = await (await fetch(INVENTARIO)).json();
        if (!r.ok || !r.catalogo.length) return;
        const abiertos = [...document.querySelectorAll("details[open] summary")].map((s) => s.textContent);
        const y = scrollY;
        pintarCatalogo(r.catalogo);
        document.querySelectorAll("details").forEach((d) => {
            if (abiertos.includes(d.querySelector("summary").textContent)) d.open = true;
        });
        if ($("lista").open) pintarRenglones();
        scrollTo({ top: y, behavior: "instant" });
    } catch (e) { /* sin conexión con el inventario: se queda la lista guardada */ }
}
actualizar();
