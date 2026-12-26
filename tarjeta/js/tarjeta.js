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
    const cada = reglas.sellosPorPremio, lineas = reglas.premios.length;
    const x0 = 34, x1 = 306, alto = 84, y0 = 62, radio = alto / 2;
    const paso = (x1 - x0) / (cada - 1);
    const h = y0 + alto * (lineas - 1) + 34;
    const svg = s("svg", {
        viewBox: `0 0 340 ${h}`, class: "filamento", role: "img",
        "aria-label": `${avance.sellos} de ${cada * lineas} sellos en esta tarjeta`
    });

    let camino = `M${x0} ${y0}`;
    for (let i = 0; i < lineas; i++) {
        const y = y0 + i * alto, derecha = i % 2 === 0, fin = derecha ? x1 : x0;
        camino += ` L${fin} ${y}`;
        if (i < lineas - 1) camino += ` A${radio} ${radio} 0 0 ${derecha ? 1 : 0} ${fin} ${y + alto}`;
    }
    svg.append(s("path", { d: camino, class: "guia" }));

    const recta = x1 - x0, curva = Math.PI * radio, n = avance.sellos;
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
    el("img", { src: "img/logo.webp", alt: "XTRUDE", width: 480, height: 118 }),
    el("p", { className: "rewards" }, "REWARDS"),
    el("p", { className: "lema" }, "Imprime. Acumula. Gana."));

function mostrar(d) {
    const a = d.avance, premio = a.premio, min = pesos(d.reglas.compraMinima);
    const cada = d.reglas.sellosPorPremio;
    const titulo = premio ? `Tu siguiente compra lleva ${premio.texto} de descuento` : `Te ${a.faltan === 1 ? "falta 1 sello" : `faltan ${a.faltan} sellos`}`;
    const detalle = premio
        ? `Válido en tu siguiente impresión 3D de ${min} o más.`
        : `para ganar ${a.siguiente} de descuento en la siguiente compra.`;
    const vence = a.vence ? new Date(a.vence).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" }) : "";
    const terminos = [
        `Se otorga 1 sello por cada compra mínima de ${min} MXN.`,
        "Máximo 1 sello por pedido.",
        ...d.reglas.premios.map((p, i) => `${(i + 1) * cada} sellos: ${p.tipo === "monto" ? `hasta ${p.texto} MXN` : p.texto} de descuento en la siguiente compra de ${min} o más.`),
        "Si el pedido supera el valor del beneficio, el cliente cubre la diferencia.",
        "Los beneficios no son canjeables por efectivo ni generan saldo a favor.",
        "No acumulable con otras promociones.",
        "Solo aplica en impresión 3D. No aplica en diseño/modelado 3D, envíos, urgencias ni materiales especiales.",
        `Tarjeta válida por ${d.reglas.mesesVigencia} meses a partir del primer sello.`
    ];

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
                el("p", {}, detalle),
                vence && el("p", { className: "vence" }, `Tarjeta válida hasta el ${vence}`))),
        boton(premio ? "Usar mi descuento" : "Pedir una impresión",
            premio ? `Hola, soy ${d.nombre} (tarjeta ${d.folio}). Quiero usar mi descuento de ${premio.texto} en una impresión 3D.`
                : `Hola, soy ${d.nombre} (tarjeta ${d.folio}). Quiero pedir una impresión 3D.`),
        el("details", {},
            el("summary", {}, "Tenerla a la mano en mi teléfono"),
            el("p", {}, "iPhone: abre esta página en Safari, toca Compartir y luego Agregar a inicio."),
            el("p", {}, "Android: en Chrome, toca los tres puntos y luego Agregar a la pantalla principal.")),
        el("details", {},
            el("summary", {}, "Términos y condiciones"),
            el("ol", {}, ...terminos.map((t) => el("li", {}, t)))),
        el("p", { className: "privacidad" }, "Angel Bryan Reyes Amezquita (XTRUDE) guarda tu nombre, WhatsApp y compras para llevar tu tarjeta y atenderte. Si no quieres promociones, escríbenos BAJA. ",
            el("a", { href: "../privacidad.html" }, "Aviso de privacidad"))
    ].filter(Boolean));
}

function mostrarVacio(titulo, texto) {
    app.replaceChildren(cabecera(),
        el("section", { className: "tarjeta vacia" }, el("h1", {}, titulo), el("p", {}, texto)),
        boton("Pedir mi tarjeta por WhatsApp", "Hola, quiero mi tarjeta XTRUDE Rewards."));
}

async function abrir() {
    const codigo = leerCodigo();
    if (!codigo) {
        mostrarVacio("Aquí vive tu tarjeta XTRUDE", "Te la mandamos por WhatsApp con tu primera impresión 3D de $250 o más.");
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
