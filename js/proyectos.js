// Al tocar un proyecto se abre con todas sus fotos.
const visor = document.getElementById("visor");

document.querySelectorAll(".trabajo").forEach((trabajo) => {
    trabajo.addEventListener("click", () => {
        const titulo = trabajo.querySelector("strong").textContent;
        const alt = trabajo.querySelector("img").alt;

        visor.querySelector(".visor-fotos").replaceChildren(
            ...trabajo.dataset.fotos.split(" ").map((ruta) => {
                const foto = new Image();
                foto.src = ruta;
                foto.alt = alt;
                return foto;
            })
        );
        visor.querySelector("h3").textContent = titulo;
        visor.querySelector(".visor-detalle").textContent = trabajo.querySelector(".trabajo-detalle").textContent;
        visor.querySelector("a").href = "https://wa.me/525661327861?text=" +
            encodeURIComponent(`Hola, vi en su página: ${titulo}. Quiero algo parecido.`);
        visor.showModal();
        visor.scrollTop = 0;
    });
});

visor.querySelector(".visor-cerrar").addEventListener("click", () => visor.close());
visor.addEventListener("click", (evento) => {
    if (evento.target === visor) visor.close();
});
