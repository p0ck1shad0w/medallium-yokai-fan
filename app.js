let ordenActual = "anime";
let obtenidas = JSON.parse(localStorage.getItem("yokai_obtenidas")) || [];
let modeloIA, webcam, escaneando = false;

const URL_MODELO = "./modelo/";

const grid = document.getElementById("grid-medallas");
const contador = document.getElementById("contador");

function renderizarMedallas() {
    grid.innerHTML = "";

    const listaOrdenada = [...MEDALLAS_DB].sort((a, b) => {
        return ordenActual === "anime"
        ? a.ordenAnime - b.ordenAnime
        : a.ordenHasbro - b.ordenHasbro;
    });

    listaOrdenada.forEach(medalla => {
        const tieneMedalla = obtenidas.includes(medalla.id);
        const numeroMostrar = ordenActual === "anime"
            ? `Ep. #${medalla.ordenAnime}`
            : `Hasbro #${medalla.ordenHasbro}`;
        
        const tarjeta = document.createElement("div");
        tarjeta.className = `medalla-card ${tieneMedalla ? "obtenida" : "faltante"}`;
        tarjeta.innerHTML = `
            <span class="badge">${numeroMostrar}</span>
            <img src="${medalla.imagen}" alt="${medalla.nombre}">
            <h3>${medalla.nombre}</h3>
            <small>${medalla.tribu} • ${medalla.serieHasbro}</small>
        `;

        tarjeta.addEventListener("click", () => toggleMedalla(medalla.id));
        grid.appendChild(tarjeta);
    });

    contador.textContent = `Obtenidas: ${obtenidas.length} / ${MEDALLAS_DB.length}`;
}

function toggleMedalla(id) {
    if (obtenidas.includes(id)) {
        obtenidas = obtenidas.filter(item => item !== id);
    } else {
        obtenidas.push(id);
    }
    localStorage.setItem("yokai_obtenidas", JSON.stringify(obtenidas));
    renderizarMedallas();
}

function registrarPorEscaneo(claseDetectada) {
    const medalla = MEDALLAS_DB.find(m => m.claseIA.toLowerCase() === claseDetectada.toLowerCase());
    if (medalla && !obtenidas.includes(medalla.id)) {
        obtenidas.push(medalla.id);
        localStorage.setItem("yokai_obtenidas", JSON.stringify(obtenidas));
        renderizarMedallas();
        document.getElementById("estado-escaner").textContent = `¡Registrada: ${medalla.nombre}!`;
    }
}

// Botones de cambio de orden
document.getElementById("btn-orden-anime").addEventListener("click", (e) => {
    ordenActual = "anime";
    e.target.classList.add("activo");
    document.getElementById("btn-orden-hasbro").classList.remove("activo");
    renderizarMedallas();
});

document.getElementById("btn-orden-hasbro").addEventListener("click", (e) => {
    ordenActual = "hasbro";
    e.target.classList.add("activo");
    document.getElementById("btn-orden-anime").classList.remove("activo");
    renderizarMedallas();
});

// Control de Cámara y Teachable Machine
document.getElementById("btn-escaner").addEventListener("click", async () => {
    const panel = document.getElementById("panel-escaner");
    const estado = document.getElementById("estado-escaner");
    panel.classList.remove("oculto");
    estado.textContent = "Cargando modelo visual...";

    if (!modeloIA) {
    modeloIA = await tmImage.load(URL_MODELO + "model.json", URL_MODELO + "metadata.json");
    }

  webcam = new tmImage.Webcam(260, 260, false); // false = usa cámara trasera en celular
    await webcam.setup({ facingMode: "environment" });
    await webcam.play();

    const contenedor = document.getElementById("webcam-container");
    contenedor.innerHTML = "";
    contenedor.appendChild(webcam.canvas);

    escaneando = true;
    estado.textContent = "Escaneando medalla...";
    buclePrediccion();
});

async function buclePrediccion() {
    if (!escaneando) return;
    webcam.update();
    const predicciones = await modeloIA.predict(webcam.canvas);

    for (let i = 0; i < predicciones.length; i++) {
    // Si la IA tiene más de 92% de seguridad, registra la medalla
    if (predicciones[i].probability > 0.92 && predicciones[i].className !== "Fondo") {
        registrarPorEscaneo(predicciones[i].className);
    }
    }
    requestAnimationFrame(buclePrediccion);
}

document.getElementById("btn-cerrar-escaner").addEventListener("click", async () => {
    escaneando = false;
    if (webcam) await webcam.stop();
    document.getElementById("panel-escaner").classList.add("oculto");
});

renderizarMedallas();