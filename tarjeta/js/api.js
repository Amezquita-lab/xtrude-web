// Habla con el servidor (o con los datos de prueba si aún no hay servidor).
const MODO_PRUEBA = !XTRUDE.servidor;

async function pedir(datos) {
    if (MODO_PRUEBA) return servidorDePrueba(datos);
    let r;
    try {
        const resp = await fetch(XTRUDE.servidor, { method: "POST", body: JSON.stringify(datos) });
        r = await resp.json();
    } catch (e) {
        throw new Error("No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.");
    }
    if (!r.ok) throw new Error(r.error);
    return r.datos;
}

// Crea elementos sin usar innerHTML, para que un nombre raro nunca se ejecute como código.
function el(etiqueta, props = {}, ...hijos) {
    const n = document.createElement(etiqueta);
    for (const [k, v] of Object.entries(props)) {
        if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
        else if (k in n && k !== "list") n[k] = v;
        else n.setAttribute(k, v);
    }
    n.append(...hijos.filter((h) => h !== null && h !== undefined && h !== false));
    return n;
}

const pesos = (n) => new Intl.NumberFormat("es-MX", {
    style: "currency", currency: "MXN", minimumFractionDigits: Number.isInteger(n) ? 0 : 2
}).format(n);
const compras = (n) => (n === 1 ? "1 compra" : `${n} compras`);
