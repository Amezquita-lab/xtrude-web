const app = document.getElementById("app");
const SVG = "http://www.w3.org/2000/svg";

function leerCodigo() {
    const c = new URLSearchParams(location.search).get("c");
    try {
        if (c) localStorage.setItem("xtrude-tarjeta", c);
        return c || localStorage.getItem("xtrude-tarjeta") || (MODO_PRUEBA ? "demo1" : "");
    } catch (e) {
        return c || (MODO_PRUEBA ? "demo1" : "");
    }
}

function s(etiqueta, atributos, texto) {
    const n = document.createElementNS(SVG, etiqueta);
    for (const [k, v] of Object.entries(atributos)) n.setAttribute(k, v);
    if (texto) n.textContent = texto;
    return n;
}

// El filamento del logo: cada compra extruye un tramo; al final de cada línea hay un premio.
function dibujarFilamento(avance, reglas) {
    const cada = reglas.comprasPorPremio, lineas = reglas.premios.length;
    const x0 = 34, x1 = 306, alto = 84, y0 = 62, radio = alto / 2;
    const paso = (x1 - x0) / (cada - 1);
    const h = y0 + alto * (lineas - 1) + 34;
    const svg = s("svg", {
        viewBox: `0 0 340 ${h}`, class: "filamento", role: "img",
        "aria-label": `${avance.enTarjeta} de ${cada * lineas} compras en esta tarjeta`
    });

    let camino = `M${x0} ${y0}`;
    for (let i = 0; i < lineas; i++) {
        const y = y0 + i * alto, derecha = i % 2 === 0, fin = derecha ? x1 : x0;
        camino += ` L${fin} ${y}`;
        if (i < lineas - 1) camino += ` A${radio} ${radio} 0 0 ${derecha ? 1 : 0} ${fin} ${y + alto}`;
    }
    svg.append(s("path", { d: camino, class: "guia" }));

    const recta = x1 - x0, curva = Math.PI * radio, n = avance.enTarjeta;
    const lineaActual = n ? Math.floor((n - 1) / cada) : 0;
    const enLinea = n ? (n - 1) % cada : 0;
    const largo = n ? lineaActual * (recta + curva) + enLinea * paso : 0;
    const total = lineas * recta + (lineas - 1) * curva;
    if (n) {
        const lleno = s("path", { d: camino, class: "extruido", "stroke-dasharray": `${Math.max(largo, 0.01)} ${total + 50}` });
        lleno.style.setProperty("--largo", largo);
        svg.append(lleno);
    }

    let punta = [x0, y0];
    for (let i = 1; i <= cada * lineas; i++) {
        const l = Math.floor((i - 1) / cada), k = (i - 1) % cada, y = y0 + l * alto;
        const x = l % 2 === 0 ? x0 + k * paso : x1 - k * paso;
        const hecho = i <= n, esPremio = k === cada - 1;
        if (i === n) punta = [x, y];
        if (esPremio) {
            svg.append(s("circle", { cx: x, cy: y, r: 23, class: "premio" + (hecho ? " hecho" : "") }));
            svg.append(s("text", { x, y: y + 5, class: "premio-texto" + (hecho ? " hecho" : "") }, reglas.premios[l].texto));
        } else {
            svg.append(s("circle", { cx: x, cy: y, r: hecho ? 5 : 6, class: "punto" + (hecho ? " hecho" : "") }));
        }
    }

    // Boquilla de la impresora, parada en la última compra.
    const arriba = n && n % cada === 0 ? 25 : 9;
    const g = s("g", { class: "boquilla", transform: `translate(${punta[0]} ${punta[1] - arriba})` });
    g.append(s("path", { d: "M-9 -24h18v13h-18z M-6 -11h12l-6 9z" }));
    svg.append(g);
    return svg;
}

function enlaceWhats(texto) {
    return `https://wa.me/${XTRUDE.whatsapp}?text=${encodeURIComponent(texto)}`;
}

function boton(texto, mensaje) {
    return el("a", { className: "boton", href: enlaceWhats(mensaje), target: "_blank", rel: "noopener" }, texto);
}

const cabecera = () => el("header", { className: "marca" },
    el("img", { src: "img/logo.webp", alt: "XTRUDE", width: 480, height: 118 }));

function mostrar(d) {
    const a = d.avance, premio = a.disponibles[0];
    const titulo = premio ? `Tienes ${premio.texto} de descuento` : `Te ${a.faltan === 1 ? "falta" : "faltan"} ${compras(a.faltan)}`;
    const detalle = premio
        ? (a.disponibles.length > 1
            ? `También tienes guardado: ${a.disponibles.slice(1).map((p) => p.texto).join(" y ")}. Se usa uno por compra.`
            : `Úsalo en tu próxima impresión 3D de ${pesos(d.reglas.compraMinima)} o más.`)
        : `y la siguiente lleva ${a.siguiente} de descuento en impresión 3D.`;

    app.replaceChildren(...[
        MODO_PRUEBA && el("p", { className: "aviso-prueba" }, "Modo de prueba: esta tarjeta es de un cliente inventado"),
        cabecera(),
        el("section", { className: "tarjeta" + (premio ? " con-premio" : "") },
            el("div", { className: "titular" },
                el("span", {}, d.nombre),
                el("span", { className: "folio" }, d.folio)),
            dibujarFilamento(a, d.reglas),
            el("div", { className: "estado" },
                el("h1", {}, titulo),
                el("p", {}, detalle))),
        boton(premio ? "Usar mi descuento" : "Pedir una impresión",
            premio ? `Hola, soy ${d.nombre} (tarjeta ${d.folio}). Quiero usar mi descuento de ${premio.texto} en una impresión 3D.`
                : `Hola, soy ${d.nombre} (tarjeta ${d.folio}). Quiero pedir una impresión 3D.`),
        el("details", {},
            el("summary", {}, "Tenerla a la mano en mi teléfono"),
            el("p", {}, "iPhone: abre esta página en Safari, toca Compartir y luego Agregar a inicio."),
            el("p", {}, "Android: en Chrome, toca los tres puntos y luego Agregar a la pantalla principal.")),
        el("details", {},
            el("summary", {}, "Cómo funciona"),
            el("p", {}, `Cada compra de impresión 3D suma. ${d.reglas.premios.map((p, i) => `Tu compra ${(i + 1) * d.reglas.comprasPorPremio} lleva ${p.texto} de descuento`).join(". ")}. Después la tarjeta vuelve a empezar.`),
            el("p", {}, `Los descuentos aplican solo en impresión 3D, con compra mínima de ${pesos(d.reglas.compraMinima)}, uno por compra. Si esa compra es menor, tu descuento queda guardado para otra.`))
    ].filter(Boolean));
}

function mostrarVacio(titulo, texto) {
    app.replaceChildren(cabecera(),
        el("section", { className: "tarjeta vacia" }, el("h1", {}, titulo), el("p", {}, texto)),
        boton("Pedir mi tarjeta por WhatsApp", "Hola, quiero mi tarjeta de cliente XTRUDE."));
}

async function abrir() {
    const codigo = leerCodigo();
    if (!codigo) {
        mostrarVacio("Aquí vive tu tarjeta XTRUDE", "Te la mandamos por WhatsApp con tu primera impresión 3D.");
        return;
    }
    try {
        mostrar(await pedir({ accion: "tarjeta", c: codigo }));
    } catch (e) {
        if (e.message.startsWith("No encontramos")) {
            try { localStorage.removeItem("xtrude-tarjeta"); } catch (x) { /* sin almacenamiento */ }
            mostrarVacio("No encontramos esta tarjeta", "Puede que el enlace esté incompleto. Pídenos el tuyo por WhatsApp.");
        } else {
            app.replaceChildren(cabecera(),
                el("section", { className: "tarjeta vacia" }, el("h1", {}, "No pudimos abrir tu tarjeta"), el("p", {}, e.message)),
                el("button", { className: "boton", onclick: () => location.reload() }, "Intentar de nuevo"));
        }
    }
}
abrir();
