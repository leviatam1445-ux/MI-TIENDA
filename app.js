const {
  cargarProductos,
  cargarAjustesTienda,
  cargarTasaGuardada,
  guardarTasa,
  obtenerTasaOficial,
  formatearBolivares,
  formatearFechaTasa,
  escaparHTML
} = window.MiTiendaCatalogo;
let productos = [];
let tasaActual = null;
let ajustesTienda = {
  whatsapp: "",
  facebook: "",
  pagos: { movil: "", binance: "", paypal: "", transferencia: "" }
};
const CART_STORAGE_KEY = "mitienda-carrito";
const REVIEWS_STORAGE_KEY = "mitienda-resenas";
let carrito = cargarCarrito();
let resenas = cargarResenas();
const IMAGEN_SIN_FOTO =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="400" viewBox="0 0 500 400"><rect width="500" height="400" fill="#f3f3f3"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#777" font-family="Arial" font-size="24">Sin imagen</text></svg>'
  );
const GRUPOS_BUSQUEDA = [
  { periferico: false, terminos: ["cpu", "procesador", "microprocesador", "computador", "computadores", "computadora", "computadoras", "ordenador", "ordenadores", "pc", "pcs", "laptop", "laptops", "laptos", "portatil", "portatiles", "notebook", "notebooks", "desktop", "escritorio"] },
  { periferico: true, terminos: ["mouse", "mice", "maus", "mause", "raton", "ratones", "puntero", "mouse inalambrico", "raton inalambrico", "mouse gamer", "raton gamer", "trackball"] },
  { periferico: true, terminos: ["mousepad", "mouse pad", "alfombrilla", "almohadilla", "pad de raton", "pad raton"] },
  { periferico: true, terminos: ["teclado", "teclados", "keyboard", "keyboards", "teclado mecanico", "teclado gamer", "numpad", "keypad"] },
  { periferico: true, terminos: ["monitor", "monitores", "pantalla", "display", "screen", "lcd", "led", "oled", "monitor gamer"] },
  { periferico: true, terminos: ["audifono", "audifonos", "auricular", "auriculares", "headphone", "headphones", "headset", "casco", "cascos", "diadema", "manos libres"] },
  { periferico: true, terminos: ["microfono", "microfonos", "micro", "mic", "micrófono", "microfono usb"] },
  { periferico: true, terminos: ["altavoz", "altavoces", "parlante", "parlantes", "bocina", "bocinas", "speaker", "speakers", "soundbar", "barra de sonido"] },
  { periferico: true, terminos: ["webcam", "webcams", "camara web", "camara", "camaras", "camera", "cameras"] },
  { periferico: true, terminos: ["impresora", "impresoras", "printer", "printers", "multifuncional"] },
  { periferico: true, terminos: ["escaner", "escaneres", "scanner", "scanners", "digitalizador"] },
  { periferico: true, terminos: ["control", "controles", "mando", "mandos", "gamepad", "joystick", "volante gamer", "control gamer"] },
  { periferico: true, terminos: ["hub usb", "usb hub", "hub", "docking", "dock station", "estacion de acoplamiento", "replicador de puertos"] },
  { periferico: true, terminos: ["cable", "cables", "hdmi", "displayport", "vga", "adaptador", "adaptadores", "convertidor", "conversor", "extension usb"] },
  { periferico: true, terminos: ["usb", "pendrive", "memoria usb", "flash drive", "memoria flash", "unidad flash", "tarjeta sd", "micro sd"] },
  { periferico: false, terminos: ["ssd", "hdd", "disco duro", "disco solido", "unidad de estado solido", "nvme", "sata", "almacenamiento", "disco externo"] },
  { periferico: false, terminos: ["ram", "memoria ram", "memoria ddr", "ddr3", "ddr4", "ddr5"] },
  { periferico: false, terminos: ["gpu", "tarjeta grafica", "placa de video", "video card", "graphics card", "grafica"] },
  { periferico: false, terminos: ["motherboard", "placa madre", "tarjeta madre", "placa base", "mainboard"] },
  { periferico: false, terminos: ["fuente de poder", "fuente de alimentacion", "psu", "power supply", "ventilador", "cooler", "disipador", "refrigeracion", "case", "gabinete"] },
  { periferico: true, terminos: ["router", "enrutador", "modem", "wifi", "wi fi", "inalambrico", "ethernet", "red", "repetidor", "access point", "punto de acceso"] },
  { periferico: false, terminos: ["telefono", "celular", "movil", "smartphone", "tablet", "tableta", "ipad", "smartwatch", "reloj inteligente"] },
  { periferico: false, terminos: ["cargador", "cargadores", "charger", "bateria", "baterias", "ups", "regulador", "protector de voltaje"] }
];
const SINONIMOS_BUSQUEDA = new Map();
const PALABRAS_IGNORADAS_BUSQUEDA = new Set([
  "a", "al", "con", "de", "del", "el", "en", "la", "las", "los", "para", "por", "un", "una", "y"
]);

GRUPOS_BUSQUEDA.forEach(({ terminos }) => {
  const grupo = new Set(terminos.map(normalizarTexto));
  grupo.forEach((termino) => {
    const existentes = SINONIMOS_BUSQUEDA.get(termino) || new Set();
    SINONIMOS_BUSQUEDA.set(termino, new Set([...existentes, ...grupo]));
  });
});

const TERMINOS_PERIFERICOS = new Set(
  GRUPOS_BUSQUEDA.filter((grupo) => grupo.periferico).flatMap((grupo) => grupo.terminos.map(normalizarTexto))
);
const TERMINOS_TECNOLOGIA = new Set([
  ...GRUPOS_BUSQUEDA.flatMap((grupo) => grupo.terminos.map(normalizarTexto)),
  "tecnologia",
  "tecnologico",
  "electronica",
  "electronico",
  "informatica",
  "informatico",
  "computacion",
  "hardware"
]);

["periferico", "perifericos", "accesorio", "accesorios"].forEach((termino) => {
  SINONIMOS_BUSQUEDA.set(termino, new Set([...TERMINOS_PERIFERICOS, "accesorio", "accesorios"]));
});
["tecnologia", "tecnologico", "electronica", "electronico", "informatica", "informatico", "computacion", "hardware"].forEach((termino) => {
  SINONIMOS_BUSQUEDA.set(termino, TERMINOS_TECNOLOGIA);
});

const productsGrid = document.getElementById("productsGrid");
const searchInput = document.getElementById("searchInput");
const searchSuggestions = document.getElementById("searchSuggestions");
const searchAutocomplete = document.querySelector(".search-autocomplete");
const categoryButtons = document.querySelectorAll(".cat-btn");
const resultsCount = document.getElementById("resultsCount");
const exchangeRateInfo = document.getElementById("exchangeRateInfo");
const productModal = document.getElementById("productModal");
const modalContent = document.getElementById("modalContent");
const closeModalBtn = document.getElementById("closeModalBtn");
const conditionFilter = document.getElementById("conditionFilter");
const sortFilter = document.getElementById("sortFilter");
const cartDrawer = document.getElementById("cartDrawer");
const cartOverlay = document.getElementById("cartOverlay");
const cartItemsContainer = document.getElementById("cartItemsContainer");
const cartCount = document.getElementById("cartCount");
const cartTotal = document.getElementById("cartTotal");
const checkoutPanel = document.getElementById("checkoutPanel");
const paymentMethods = document.getElementById("paymentMethods");
const checkoutWhatsAppBtn = document.getElementById("checkoutWhatsAppBtn");
const checkoutBtn = document.getElementById("checkoutBtn");
const serviceRequestForm = document.getElementById("serviceRequestForm");
const serviceRequestStatus = document.getElementById("serviceRequestStatus");
const assistantPanel = document.getElementById("assistantPanel");
const assistantToggle = document.getElementById("assistantToggle");
const assistantClose = document.getElementById("assistantClose");
const assistantMessages = document.getElementById("assistantMessages");
const assistantSuggestions = document.getElementById("assistantSuggestions");
const assistantForm = document.getElementById("assistantForm");
const assistantInput = document.getElementById("assistantInput");

let categoriaActual = "todos";
let categoryObserver = null;
let revealObserver = null;
let sugerenciaActiva = -1;

function obtenerNumeroWhatsApp() {
  const numero = String(ajustesTienda.whatsapp || "").replace(/\D/g, "");
  return numero.startsWith("0") ? `58${numero.slice(1)}` : numero;
}

function obtenerImagenes(producto) {
  const imagenes = Array.isArray(producto.imagenes) ? producto.imagenes : [];
  return [...new Set([...imagenes, producto.imagen].filter(Boolean))];
}

function obtenerIconoProducto(producto) {
  const iconosPorCategoria = {
    ordenadores: "🖥️",
    tecnologia: "⚡",
    hogar: "🏠",
    accesorios: "🎒"
  };
  return iconosPorCategoria[normalizarTexto(producto.categoria || "")] || "📦";
}

function cargarResenas() {
  const guardadas = localStorage.getItem(REVIEWS_STORAGE_KEY);
  if (guardadas === null) return [];

  const datos = JSON.parse(guardadas);
  if (!Array.isArray(datos)) {
    throw new Error("Las reseñas guardadas no tienen un formato válido.");
  }
  return datos;
}

function guardarResenas() {
  localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(resenas));
}

function obtenerResenasProducto(id) {
  return resenas.filter((resena) => Number(resena.productId) === Number(id));
}

function calcularPromedioResenas(resenasProducto, campo) {
  if (resenasProducto.length === 0) return 0;
  const total = resenasProducto.reduce((suma, resena) => suma + Number(resena[campo]), 0);
  return total / resenasProducto.length;
}

function renderizarEstrellas(puntuacion) {
  const estrellasLlenas = Math.max(0, Math.min(5, Math.round(puntuacion)));
  return `<span class="review-stars" aria-hidden="true">${"★".repeat(estrellasLlenas)}${"☆".repeat(5 - estrellasLlenas)}</span>`;
}

function renderizarCalificacionTarjeta(producto) {
  const resenasProducto = obtenerResenasProducto(producto.id);
  if (resenasProducto.length === 0) {
    return `<p class="product-card__rating" data-rating-product="${producto.id}">Aún sin reseñas</p>`;
  }

  const promedio = calcularPromedioResenas(resenasProducto, "qualityRating");
  return `
    <p class="product-card__rating" data-rating-product="${producto.id}" aria-label="Calidad del producto: ${promedio.toFixed(1)} de 5, ${resenasProducto.length} reseñas">
      ${renderizarEstrellas(promedio)}
      <span>${promedio.toFixed(1)} · ${resenasProducto.length} ${resenasProducto.length === 1 ? "reseña" : "reseñas"}</span>
    </p>
  `;
}

function renderizarResenasProducto(producto, abierto = false) {
  const resenasProducto = obtenerResenasProducto(producto.id);
  const promedioCalidad = calcularPromedioResenas(resenasProducto, "qualityRating");
  const promedioAtencion = calcularPromedioResenas(resenasProducto, "attentionRating");
  const listaResenas = resenasProducto.length
    ? resenasProducto.map((resena) => {
        const fecha = Date.parse(resena.date)
          ? new Date(resena.date).toLocaleDateString("es-VE")
          : "";
        return `
          <article class="review-card">
            <header class="review-card__header">
              <strong>${escaparHTML(resena.name || "Cliente")}</strong>
              <time>${escaparHTML(fecha)}</time>
            </header>
            <div class="review-card__category">
              <span>Calidad del producto</span>
              ${renderizarEstrellas(Number(resena.qualityRating))}
              <strong>${Number(resena.qualityRating)}/5</strong>
            </div>
            <p class="review-card__text">${escaparHTML(resena.qualityText)}</p>
            <div class="review-card__category">
              <span>Atención recibida</span>
              ${renderizarEstrellas(Number(resena.attentionRating))}
              <strong>${Number(resena.attentionRating)}/5</strong>
            </div>
            <p class="review-card__text">${escaparHTML(resena.attentionText)}</p>
          </article>
        `;
      }).join("")
    : '<p class="review-empty">Todavía no hay reseñas. ¡Sé la primera persona en compartir tu experiencia!</p>';

  return `
    <details class="reviews-section" aria-labelledby="reviewsTitle" ${abierto ? "open" : ""}>
      <summary class="reviews-section__heading">
        <div>
          <span class="reviews-section__eyebrow">Opiniones de clientes</span>
          <h3 id="reviewsTitle">Calificaciones y reseñas</h3>
        </div>
        <span class="reviews-section__count">${resenasProducto.length} ${resenasProducto.length === 1 ? "reseña" : "reseñas"}</span>
      </summary>
      <div class="reviews-section__content">
      ${
        resenasProducto.length
          ? `<div class="review-summary">
              <div class="review-summary__item">
                <span>Calidad del producto</span>
                <strong>${renderizarEstrellas(promedioCalidad)} ${promedioCalidad.toFixed(1)} / 5</strong>
              </div>
              <div class="review-summary__item">
                <span>Atención recibida</span>
                <strong>${renderizarEstrellas(promedioAtencion)} ${promedioAtencion.toFixed(1)} / 5</strong>
              </div>
            </div>`
          : ""
      }
      <form class="review-form" data-review-form data-review-product-id="${producto.id}">
        <h4>Comparte tu experiencia</h4>
        <label class="review-form__name">
          Tu nombre <span>(opcional)</span>
          <input type="text" name="reviewerName" maxlength="60" autocomplete="name" placeholder="¿Cómo te llamamos?" />
        </label>
        <fieldset class="review-form__rating-group">
          <legend>¿Qué te pareció la calidad del producto?</legend>
          <div class="review-rating">
            ${[1, 2, 3, 4, 5].map((valor) => `
              <label class="review-rating__option" title="${valor} ${valor === 1 ? "estrella" : "estrellas"}">
                <input type="radio" name="qualityRating" value="${valor}" required />
                <span aria-hidden="true">★</span>
                <span class="visually-hidden">${valor} ${valor === 1 ? "estrella" : "estrellas"}</span>
              </label>
            `).join("")}
          </div>
        </fieldset>
        <label class="review-form__comment">
          Reseña sobre la calidad
          <textarea name="qualityText" maxlength="500" rows="3" placeholder="Cuéntanos qué te pareció el producto..." required></textarea>
        </label>
        <fieldset class="review-form__rating-group">
          <legend>¿Cómo fue la atención recibida?</legend>
          <div class="review-rating">
            ${[1, 2, 3, 4, 5].map((valor) => `
              <label class="review-rating__option" title="${valor} ${valor === 1 ? "estrella" : "estrellas"}">
                <input type="radio" name="attentionRating" value="${valor}" required />
                <span aria-hidden="true">★</span>
                <span class="visually-hidden">${valor} ${valor === 1 ? "estrella" : "estrellas"}</span>
              </label>
            `).join("")}
          </div>
        </fieldset>
        <label class="review-form__comment">
          Reseña sobre la atención
          <textarea name="attentionText" maxlength="500" rows="3" placeholder="Cuéntanos cómo te atendieron..." required></textarea>
        </label>
        <button class="review-form__submit" type="submit">Publicar reseña</button>
        <p class="review-form__status" id="reviewFormStatus" role="status" tabindex="-1"></p>
      </form>
      <div class="review-list" aria-label="Reseñas de clientes">${listaResenas}</div>
      </div>
    </details>
  `;
}

function normalizarTexto(texto) {
  return String(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function obtenerSinonimosParciales(termino) {
  const sinonimosExactos = SINONIMOS_BUSQUEDA.get(termino);
  if (sinonimosExactos) return sinonimosExactos;
  if (termino.length < 2) return new Set([termino]);

  const sinonimos = new Set([termino]);
  SINONIMOS_BUSQUEDA.forEach((_, alias) => {
    const palabrasAlias = normalizarTexto(alias).split(" ");
    if (!palabrasAlias.some((palabra) => palabra.startsWith(termino))) return;
    sinonimos.add(alias);
  });
  return sinonimos;
}

function coincideBusqueda(producto, consulta) {
  const terminos = normalizarTexto(consulta)
    .split(" ")
    .filter((termino) => termino && !PALABRAS_IGNORADAS_BUSQUEDA.has(termino));
  if (terminos.length === 0) return true;

  const especificaciones = Object.values(producto.especificaciones || {}).join(" ");
  const textoProducto = ` ${normalizarTexto([
    producto.titulo,
    producto.categoria,
    producto.descripcion,
    especificaciones
  ].join(" "))} `;
  const palabrasProducto = textoProducto.trim().split(" ");

  return terminos.every((termino) => {
    const sinonimos = obtenerSinonimosParciales(termino);
    return [...sinonimos].some((sinonimo) =>
      textoProducto.includes(` ${normalizarTexto(sinonimo)} `)
    ) || palabrasProducto.some((palabra) => palabra.startsWith(termino));
  });
}

function coincideBusquedaDirecta(producto, consulta) {
  const terminos = normalizarTexto(consulta)
    .split(" ")
    .filter((termino) => termino && !PALABRAS_IGNORADAS_BUSQUEDA.has(termino));
  const especificaciones = Object.values(producto.especificaciones || {}).join(" ");
  const palabrasProducto = normalizarTexto([
    producto.titulo,
    producto.categoria,
    producto.descripcion,
    especificaciones
  ].join(" ")).split(" ");

  return terminos.length > 0 &&
    terminos.every((termino) => palabrasProducto.some((palabra) => palabra.startsWith(termino)));
}

function cerrarSugerenciasBusqueda() {
  searchSuggestions.hidden = true;
  searchSuggestions.innerHTML = "";
  sugerenciaActiva = -1;
  searchInput.setAttribute("aria-expanded", "false");
  searchInput.removeAttribute("aria-activedescendant");
}

function renderizarSugerenciasBusqueda() {
  const consulta = searchInput.value.trim();
  if (normalizarTexto(consulta).length < 2) {
    cerrarSugerenciasBusqueda();
    return;
  }

  const condicion = conditionFilter.value;
  const productosDisponibles = productos
    .filter((producto) => {
      const categoriaProducto = normalizarTexto(producto.categoria || "");
      const condicionProducto =
        producto.especificaciones && producto.especificaciones.Condición
          ? producto.especificaciones.Condición
          : "Nuevo";
      return (
        (categoriaActual === "todos" || categoriaProducto === categoriaActual) &&
        (condicion === "todos" || condicionProducto === condicion)
      );
    });
  const coincidenciasDirectas = productosDisponibles.filter((producto) =>
    coincideBusquedaDirecta(producto, consulta)
  );
  const sugerencias = (coincidenciasDirectas.length
    ? coincidenciasDirectas
    : productosDisponibles.filter((producto) => coincideBusqueda(producto, consulta))
  ).slice(0, 6);

  if (sugerencias.length === 0) {
    cerrarSugerenciasBusqueda();
    return;
  }

  sugerenciaActiva = -1;
  searchInput.removeAttribute("aria-activedescendant");
  const nombresCategorias = {
    ordenadores: "Ordenadores",
    tecnologia: "Tecnología",
    hogar: "Hogar",
    accesorios: "Accesorios"
  };
  searchSuggestions.innerHTML = sugerencias.map((producto, indice) => {
    const imagen = escaparHTML(obtenerImagenes(producto)[0] || IMAGEN_SIN_FOTO);
    const titulo = escaparHTML(producto.titulo);
    const categoria = nombresCategorias[normalizarTexto(producto.categoria || "")] || "Producto";
    return `
      <li
        class="search-suggestion"
        id="search-option-${indice}"
        role="option"
        aria-selected="false"
        data-search-product="${producto.id}"
      >
        <img src="${imagen}" alt="" />
        <span class="search-suggestion__text">
          <strong>${titulo}</strong>
          <small>${categoria} · $ ${Number(producto.precio).toFixed(2)} USD</small>
        </span>
      </li>
    `;
  }).join("");
  searchSuggestions.hidden = false;
  searchInput.setAttribute("aria-expanded", "true");
}

function activarSugerenciaBusqueda(indice) {
  const sugerencias = [...searchSuggestions.querySelectorAll("[role='option']")];
  if (sugerencias.length === 0) return;

  sugerenciaActiva = (indice + sugerencias.length) % sugerencias.length;
  sugerencias.forEach((sugerencia, posicion) => {
    const activa = posicion === sugerenciaActiva;
    sugerencia.setAttribute("aria-selected", String(activa));
    if (activa) {
      searchInput.setAttribute("aria-activedescendant", sugerencia.id);
      sugerencia.scrollIntoView({ block: "nearest" });
    }
  });
}

function seleccionarSugerenciaBusqueda(id) {
  const producto = productos.find((item) => Number(item.id) === Number(id));
  if (!producto) return;

  searchInput.value = producto.titulo;
  cerrarSugerenciasBusqueda();
  renderProductos();
  searchInput.focus();
}

function responderAyudante(pregunta) {
  const consulta = normalizarTexto(pregunta);

  if (/^(hola|buenas|buenos dias|buenas tardes|hey)\b/.test(consulta)) {
    return "¡Hola! Puedo ayudarte a buscar productos, usar el carrito, revisar pagos o resolver problemas comunes. ¿Qué necesitas?";
  }

  if (/\b(envio|envios|entrega|entregas|despacho|delivery)\b/.test(consulta)) {
    return "La tienda no muestra tarifas ni zonas de entrega. Puedes coordinar esos detalles al confirmar tu pedido por WhatsApp.";
  }

  if (/\b(soy|eres|asistente|robot)\b/.test(consulta)) {
    return "Soy el ayudante automático de MiTienda. Puedo orientarte sobre búsquedas, productos, carrito, pagos y problemas comunes.";
  }

  if (/\b(error|problema|falla|fallo|no funciona|no carga|no aparece|no puedo)\b/.test(consulta)) {
    if (/\b(pago|pagos|paypal|binance|transferencia|movil)\b/.test(consulta)) {
      return "Si el pago da error, verifica que elegiste un método disponible y revisa sus datos. La tienda no procesa el cobro: el pedido se confirma por WhatsApp. Si sigue fallando, dime qué mensaje aparece.";
    }
    if (/\b(carrito|agregar|agrego|producto)\b/.test(consulta)) {
      return "Actualiza la página e inténtalo otra vez. Revisa si el producto aparece en el carrito y si el contador cambia. Si persiste, dime qué producto y qué mensaje ves.";
    }
    return "Prueba actualizar la página y volver a intentarlo. Si el problema continúa, dime qué estabas haciendo y qué mensaje apareció para orientarte.";
  }

  if (/\b(pago|pagos|paypal|binance|transferencia|movil)\b/.test(consulta)) {
    return "Abre el carrito y pulsa «Continuar al pago». Allí puedes elegir Pago móvil, Binance Pay, PayPal o transferencia. Para enviar el pedido, pulsa «Confirmar pedido por WhatsApp».";
  }

  if (/\b(carrito|agregar|agrego|comprar|pedido)\b/.test(consulta)) {
    return "Pulsa «Agregar al carrito» en el producto. Desde el carrito puedes cambiar cantidades o quitar artículos. Luego elige «Continuar al pago» para seleccionar cómo pagar.";
  }

  if (/\b(buscar|busco|encuentro|encuentra|buscador)\b/.test(consulta)) {
    return "Escribe el nombre o tipo de producto en la barra superior. También reconoce términos relacionados, por ejemplo «mouse» y «ratón», o «CPU» y «laptop».";
  }

  if (/\b(ayuda|ayudar|ayudame)\b/.test(consulta)) {
    return "Claro. Puedo ayudarte a encontrar productos, explicar el carrito y los pagos, o sugerir pasos para resolver un problema. Cuéntame qué necesitas.";
  }

  const palabrasIgnoradas = new Set([
    ...PALABRAS_IGNORADAS_BUSQUEDA,
    "busco", "buscas", "buscar", "busqueda", "cual", "cuanto", "cuesta", "donde",
    "es", "hay", "hola", "me", "muestra", "necesito", "ofrecen", "precio",
    "producto", "productos", "quiero", "que", "tienen", "tienes", "venden"
  ]);
  const terminos = consulta.split(" ").filter((termino) => !palabrasIgnoradas.has(termino));

  if (terminos.length === 0 && /\b(catalogo|productos|tienda)\b/.test(consulta)) {
    return `La tienda tiene ${productos.length} productos. Puedes explorar las categorías o escribir lo que buscas en el buscador.`;
  }

  const coincidencias = productos.filter((producto) =>
    coincideBusqueda(producto, terminos.join(" "))
  );
  if (coincidencias.length > 0) {
    const lista = coincidencias.slice(0, 4)
      .map((producto) => `${producto.titulo} — $ ${Number(producto.precio).toFixed(2)} USD`)
      .join("\n");
    const adicionales = coincidencias.length > 4
      ? `\nY ${coincidencias.length - 4} producto(s) más.`
      : "";
    return `Encontré estos productos:\n${lista}${adicionales}\nPuedes verlos en los resultados de la tienda.`;
  }

  return "No encontré coincidencias con esa consulta. Prueba con otra palabra, un sinónimo o una categoría como Tecnología u Ordenadores.";
}

function agregarMensajeAyudante(texto, tipo) {
  const mensaje = document.createElement("p");
  mensaje.className = `assistant-message assistant-message--${tipo}`;
  mensaje.textContent = texto;
  assistantMessages.appendChild(mensaje);
  assistantMessages.scrollTop = assistantMessages.scrollHeight;
}

function enviarPreguntaAyudante(pregunta) {
  const texto = pregunta.trim();
  if (!texto) return;
  agregarMensajeAyudante(texto, "user");
  agregarMensajeAyudante(responderAyudante(texto), "bot");
}

function cambiarAyudanteAbierto(abierto) {
  assistantPanel.hidden = !abierto;
  assistantPanel.setAttribute("aria-hidden", String(!abierto));
  assistantToggle.setAttribute("aria-expanded", String(abierto));
  if (abierto) assistantInput.focus();
}

function cargarCarrito() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
    return Array.isArray(guardado)
      ? guardado.filter((item) => Number.isFinite(Number(item.productId)) && Number(item.quantity) > 0)
      : [];
  } catch (error) {
    console.error("No se pudo cargar el carrito guardado:", error);
    return [];
  }
}

function guardarCarrito() {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(carrito));
}

function abrirCarrito() {
  cartDrawer.classList.add("active");
  cartOverlay.classList.add("active");
}

function cerrarCarrito() {
  cartDrawer.classList.remove("active");
  cartOverlay.classList.remove("active");
}

function mostrarCarrito() {
  const productosCarrito = carrito
    .map((item) => ({
      item,
      producto: productos.find((producto) => Number(producto.id) === Number(item.productId))
    }))
    .filter((entry) => entry.producto);
  const unidades = productosCarrito.reduce((total, entry) => total + Number(entry.item.quantity), 0);
  const total = productosCarrito.reduce(
    (suma, entry) => suma + Number(entry.producto.precio) * Number(entry.item.quantity),
    0
  );
  cartCount.textContent = String(unidades);
  cartTotal.textContent = `$ ${total.toFixed(2)} USD`;

  if (!productosCarrito.length) {
    cartItemsContainer.innerHTML = '<p class="cart-empty">Tu carrito está esperando productos.</p>';
    checkoutPanel.hidden = true;
    checkoutBtn.hidden = false;
    checkoutBtn.disabled = true;
    return;
  }

  checkoutBtn.disabled = false;
  cartItemsContainer.innerHTML = productosCarrito
    .map(({ item, producto }) => {
      const titulo = escaparHTML(producto.titulo);
      const imagen = escaparHTML(obtenerImagenes(producto)[0] || IMAGEN_SIN_FOTO);
      return `
        <article class="cart-item">
          <img class="cart-item__image" src="${imagen}" alt="${titulo}" />
          <div class="cart-item__info">
            <h3>${titulo}</h3>
            <strong>$ ${(Number(producto.precio) * Number(item.quantity)).toFixed(2)}</strong>
            <div class="cart-item__controls">
              <button type="button" data-cart-change="-1" data-product-id="${producto.id}" aria-label="Quitar una unidad">−</button>
              <span>${Number(item.quantity)}</span>
              <button type="button" data-cart-change="1" data-product-id="${producto.id}" aria-label="Agregar una unidad">+</button>
              <button type="button" class="cart-item__remove" data-cart-remove="${producto.id}">Quitar</button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function agregarAlCarrito(id) {
  const existente = carrito.find((item) => Number(item.productId) === Number(id));
  if (existente) {
    existente.quantity += 1;
  } else {
    carrito.push({ productId: Number(id), quantity: 1 });
  }
  guardarCarrito();
  mostrarCarrito();
  abrirCarrito();
}

function renderizarMediosDePago() {
  const opciones = [
    ["movil", "Pago móvil", ajustesTienda.pagos.movil],
    ["binance", "Binance Pay", ajustesTienda.pagos.binance],
    ["paypal", "PayPal", ajustesTienda.pagos.paypal],
    ["transferencia", "Transferencia bancaria", ajustesTienda.pagos.transferencia]
  ];

  paymentMethods.innerHTML = opciones.map(([id, nombre, detalle], indice) => `
    <label class="payment-option">
      <input type="radio" name="paymentMethod" value="${id}" ${indice === 0 ? "checked" : ""} />
      <span class="payment-option__content">
        <strong>${nombre}</strong>
        <span>${escaparHTML(detalle || "Los datos se confirman al finalizar el pedido.")}</span>
      </span>
    </label>
  `).join("");
}

function renderProductos() {
  const textoBusqueda = searchInput.value.trim();
  const condicion = conditionFilter.value;
  const orden = sortFilter.value;

  const filtrados = productos
    .filter((prod) => {
      const categoriaProducto = String(prod.categoria || "").toLowerCase();
      const condicionProducto =
        prod.especificaciones && prod.especificaciones.Condición
          ? prod.especificaciones.Condición
          : "Nuevo";
      const coincideCategoria =
        categoriaActual === "todos" || categoriaProducto === categoriaActual;
      const coincideTexto = coincideBusqueda(prod, textoBusqueda);
      const coincideCondicion =
        condicion === "todos" || condicionProducto === condicion;
      return coincideCategoria && coincideTexto && coincideCondicion;
    })
    .sort((a, b) => {
      if (orden === "menor-precio") return Number(a.precio) - Number(b.precio);
      if (orden === "mayor-precio") return Number(b.precio) - Number(a.precio);
      return Number(a.id) - Number(b.id);
    });

  resultsCount.textContent = `${filtrados.length} ${
    filtrados.length === 1 ? "producto" : "productos"
  }`;

  if (filtrados.length === 0) {
    productsGrid.innerHTML = "<p>No se encontraron productos con esa búsqueda.</p>";
    return;
  }

  if (categoriaActual !== "todos") {
    productsGrid.className = "products-grid";
    productsGrid.innerHTML = renderTarjetas(filtrados);
  } else {
    const categorias = [
      { id: "ordenadores", nombre: "Más vendidos en Ordenadores", clase: "ordenadores" },
      { id: "tecnologia", nombre: "Tecnología destacada", clase: "tecnologia" },
      { id: "hogar", nombre: "Ideas para el Hogar", clase: "hogar" },
      { id: "accesorios", nombre: "Accesorios populares", clase: "accesorios" }
    ];

    productsGrid.className = "category-showcase";
    productsGrid.innerHTML = categorias
      .map((categoria) => {
        const productosCategoria = filtrados.filter(
          (prod) => String(prod.categoria || "").toLowerCase() === categoria.id
        );
        if (productosCategoria.length === 0) return "";
        return `
          <section class="category-section reveal-section" data-category-section="${categoria.id}">
            <div class="category-section__heading">
              <div>
                <span class="category-section__eyebrow">${productosCategoria.length} ${
                  productosCategoria.length === 1 ? "artículo" : "artículos"
                }</span>
                <h2>${categoria.nombre}</h2>
              </div>
              <button type="button" class="category-section__button" data-view-category="${categoria.id}">
                Ver categoría
              </button>
            </div>
            <div class="products-grid category-section__grid">
              ${renderTarjetas(productosCategoria)}
            </div>
          </section>
        `;
      })
      .join("");
  }

  configurarAnimaciones();
}

function renderTarjetas(listaProductos) {
  return listaProductos
    .map((prod, indice) => {
      const titulo = escaparHTML(prod.titulo);
      const imagen = escaparHTML(obtenerImagenes(prod)[0] || IMAGEN_SIN_FOTO);
      return `
        <article class="product-card reveal-card" style="--reveal-delay: ${indice * 70}ms">
          <button class="product-card__image-button" type="button" data-product-id="${prod.id}" aria-label="Ver detalles de ${titulo}">
            <img src="${imagen}" alt="${titulo}" class="product-card__img" />
          </button>
          <div class="product-card__body">
            <div class="product-card__price">$ ${Number(prod.precio)} USD</div>
            ${
              tasaActual
                ? `<div class="product-card__price-bs">${formatearBolivares(Number(prod.precio) * tasaActual)}</div>`
                : ""
            }
            ${
              prod.envioGratis
                ? '<div class="product-card__shipping">Envío gratis</div>'
                : ""
            }
            <h2 class="product-card__title">${titulo}</h2>
            ${renderizarCalificacionTarjeta(prod)}
            <button type="button" class="product-card__details" data-product-id="${prod.id}">
              Ver especificaciones
            </button>
            <button type="button" class="product-card__add-cart" data-add-cart="${prod.id}">
              Agregar al carrito
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

function configurarAnimaciones() {
  if (revealObserver) revealObserver.disconnect();
  revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px" }
  );

  document.querySelectorAll(".reveal-card, .reveal-section").forEach((elemento) => {
    revealObserver.observe(elemento);
  });

  if (categoriaActual !== "todos") {
    if (categoryObserver) categoryObserver.disconnect();
    return;
  }
  if (categoryObserver) categoryObserver.disconnect();
  categoryObserver = new IntersectionObserver(
    (entries) => {
      const visibles = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visibles.length === 0) return;
      actualizarCategoriaActiva(visibles[0].target.dataset.categorySection);
    },
    { threshold: [0.25, 0.45, 0.65], rootMargin: "-20% 0px -55%" }
  );

  document.querySelectorAll("[data-category-section]").forEach((seccion) => {
    categoryObserver.observe(seccion);
  });
}

function actualizarCategoriaActiva(categoria) {
  categoryButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.category === categoria);
  });
}

function abrirDetalleProducto(id) {
  const producto = productos.find((item) => item.id === Number(id));
  if (!producto) return;

  const especificacionesProducto = producto.especificaciones || {};
  const imagenes = obtenerImagenes(producto);
  const tieneImagenPrincipal = imagenes.length > 0;
  const imagenPrincipal = escaparHTML(imagenes[0] || IMAGEN_SIN_FOTO);
  const entradaDescripcion = Object.entries(especificacionesProducto)
    .find(([nombre]) => normalizarTexto(nombre) === "descripcion");
  const descripcionProducto = String(
    producto.descripcion || (entradaDescripcion && entradaDescripcion[1]) || ""
  ).trim();
  const descripcionBreve = descripcionProducto.length > 240
    ? `${descripcionProducto.slice(0, 240).trim()}…`
    : descripcionProducto;
  const especificacionesProductoVisibles = Object.entries(especificacionesProducto)
    .filter(([nombre]) => !["condicion", "descripcion"].includes(normalizarTexto(nombre)));
  const especificaciones = especificacionesProductoVisibles
    .map(
      ([nombre, valor]) =>
        `<div class="spec-row"><dt>${escaparHTML(nombre)}</dt><dd>${escaparHTML(valor)}</dd></div>`
    )
    .join("");

  modalContent.innerHTML = `
    <div class="product-detail">
      <div class="product-detail__gallery">
        <div class="product-detail__image-wrap ${tieneImagenPrincipal ? "" : "is-fallback"}">
          <img id="productDetailImage" src="${imagenPrincipal}" alt="${escaparHTML(producto.titulo)}" class="product-detail__img" ${tieneImagenPrincipal ? "" : "hidden"} />
          <div class="product-detail__image-fallback" role="img" aria-label="Imagen de ${escaparHTML(producto.titulo)} no disponible" ${tieneImagenPrincipal ? "hidden" : ""}>
            <span class="product-detail__fallback-icon" aria-hidden="true">${obtenerIconoProducto(producto)}</span>
            <span class="product-detail__fallback-eyebrow">VISTA DEL PRODUCTO</span>
            <strong>${escaparHTML(producto.titulo)}</strong>
            <span class="product-detail__fallback-caption">Conoce sus detalles y especificaciones</span>
          </div>
        </div>
        ${
          imagenes.length > 1
            ? `<div class="product-detail__thumbnails">${imagenes.map((imagen, indice) => `
                <button type="button" class="product-detail__thumbnail ${indice === 0 ? "active" : ""}" data-gallery-src="${escaparHTML(imagen)}" aria-label="Ver foto ${indice + 1}">
                  <img src="${escaparHTML(imagen)}" alt="" />
                </button>
              `).join("")}</div>`
            : ""
        }
      </div>
      <div class="product-detail__info">
        <p class="product-detail__condition">${escaparHTML(especificacionesProducto.Condición || "")}</p>
        <h2 id="productDetailTitle">${escaparHTML(producto.titulo)}</h2>
        <p class="product-detail__price">$ ${Number(producto.precio)} USD</p>
        ${
          tasaActual
            ? `<p class="product-detail__price-bs">${formatearBolivares(Number(producto.precio) * tasaActual)}</p>`
            : ""
        }
        ${
          descripcionProducto
            ? `<div class="product-detail__description">
                <p>${escaparHTML(descripcionBreve)}</p>
                ${
                  descripcionProducto.length > 240
                    ? `<details class="product-detail__description-more">
                        <summary>Leer descripción completa</summary>
                        <p>${escaparHTML(descripcionProducto)}</p>
                      </details>`
                    : ""
                }
              </div>`
            : ""
        }
        ${
          producto.envioGratis
            ? '<p class="product-card__shipping">Envío gratis</p>'
            : ""
        }
        ${
          especificacionesProductoVisibles.length
            ? `<details class="product-specifications">
                <summary>
                  <span>Especificaciones</span>
                  <span class="product-specifications__count">${especificacionesProductoVisibles.length} detalles</span>
                </summary>
                <dl class="spec-list">${especificaciones}</dl>
              </details>`
            : ""
        }
        <div class="product-contact">
          ${
            ajustesTienda.facebook
              ? `<a class="contact-link contact-link--facebook" href="${escaparHTML(ajustesTienda.facebook)}" target="_blank" rel="noopener noreferrer">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.4c0-3.03 1.8-4.71 4.55-4.71 1.32 0 2.7.24 2.7.24v2.99h-1.52c-1.5 0-1.98.94-1.98 1.9v2.25h3.37l-.54 3.49h-2.83V24C19.61 23.1 24 18.1 24 12.07Z"/></svg>
                  <span>Facebook</span>
                </a>`
              : ""
          }
        </div>
      </div>
    </div>
    ${renderizarResenasProducto(producto)}
  `;
  productModal.classList.add("active");
  productModal.setAttribute("aria-hidden", "false");
  closeModalBtn.focus();
}

function cerrarDetalleProducto() {
  productModal.classList.remove("active");
  productModal.setAttribute("aria-hidden", "true");
}

// Eventos de búsqueda y filtro
searchInput.addEventListener("input", () => {
  renderProductos();
  renderizarSugerenciasBusqueda();
});
searchInput.addEventListener("focus", renderizarSugerenciasBusqueda);
searchInput.addEventListener("keydown", (event) => {
  const cantidadSugerencias = searchSuggestions.querySelectorAll("[role='option']").length;
  if (event.key === "ArrowDown" && cantidadSugerencias > 0) {
    event.preventDefault();
    activarSugerenciaBusqueda(sugerenciaActiva + 1);
  } else if (event.key === "ArrowUp" && cantidadSugerencias > 0) {
    event.preventDefault();
    activarSugerenciaBusqueda(sugerenciaActiva < 0 ? cantidadSugerencias - 1 : sugerenciaActiva - 1);
  } else if (event.key === "Enter" && sugerenciaActiva >= 0) {
    event.preventDefault();
    const sugerencia = searchSuggestions.querySelectorAll("[role='option']")[sugerenciaActiva];
    if (sugerencia) seleccionarSugerenciaBusqueda(sugerencia.dataset.searchProduct);
  } else if (event.key === "Enter") {
    cerrarSugerenciasBusqueda();
  } else if (event.key === "Escape") {
    cerrarSugerenciasBusqueda();
  }
});
searchSuggestions.addEventListener("mousedown", (event) => {
  if (event.target.closest("[data-search-product]")) event.preventDefault();
});
searchSuggestions.addEventListener("error", (event) => {
  const imagen = event.target;
  if (!imagen.matches("img") || imagen.dataset.fallback) return;
  imagen.dataset.fallback = "true";
  imagen.src = IMAGEN_SIN_FOTO;
}, true);
searchSuggestions.addEventListener("click", (event) => {
  const sugerencia = event.target.closest("[data-search-product]");
  if (sugerencia) seleccionarSugerenciaBusqueda(sugerencia.dataset.searchProduct);
});
document.getElementById("searchBtn").addEventListener("click", () => {
  cerrarSugerenciasBusqueda();
  renderProductos();
});
document.addEventListener("click", (event) => {
  if (!searchAutocomplete.contains(event.target)) cerrarSugerenciasBusqueda();
});

categoryButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    categoryButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    categoriaActual = btn.dataset.category;
    renderProductos();
    renderizarSugerenciasBusqueda();

    if (categoriaActual === "todos") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      document.querySelector(".results-info").scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }
  });
});

conditionFilter.addEventListener("change", () => {
  renderProductos();
  renderizarSugerenciasBusqueda();
});
sortFilter.addEventListener("change", renderProductos);

productsGrid.addEventListener("click", (event) => {
  const botonCategoria = event.target.closest("[data-view-category]");
  if (botonCategoria) {
    const categoria = botonCategoria.dataset.viewCategory;
    const boton = [...categoryButtons].find(
      (item) => item.dataset.category === categoria
    );
    if (boton) boton.click();
  }
});

productsGrid.addEventListener("click", (event) => {
  const botonDetalle = event.target.closest("[data-product-id]");
  if (botonDetalle) abrirDetalleProducto(botonDetalle.dataset.productId);
});

productsGrid.addEventListener("click", (event) => {
  const botonAgregar = event.target.closest("[data-add-cart]");
  if (botonAgregar) agregarAlCarrito(botonAgregar.dataset.addCart);
});

document.getElementById("openCartBtn").addEventListener("click", () => {
  mostrarCarrito();
  abrirCarrito();
});
document.getElementById("closeCartBtn").addEventListener("click", cerrarCarrito);
cartOverlay.addEventListener("click", cerrarCarrito);
document.getElementById("clearCartBtn").addEventListener("click", () => {
  carrito = [];
  guardarCarrito();
  mostrarCarrito();
});

cartItemsContainer.addEventListener("click", (event) => {
  const botonCambio = event.target.closest("[data-cart-change]");
  const botonQuitar = event.target.closest("[data-cart-remove]");
  if (botonQuitar) {
    carrito = carrito.filter(
      (item) => Number(item.productId) !== Number(botonQuitar.dataset.cartRemove)
    );
  } else if (botonCambio) {
    const item = carrito.find(
      (producto) => Number(producto.productId) === Number(botonCambio.dataset.productId)
    );
    if (!item) return;
    item.quantity += Number(botonCambio.dataset.cartChange);
    if (item.quantity <= 0) {
      carrito = carrito.filter((producto) => producto !== item);
    }
  } else {
    return;
  }
  guardarCarrito();
  mostrarCarrito();
});

checkoutBtn.addEventListener("click", () => {
  renderizarMediosDePago();
  checkoutPanel.hidden = false;
  checkoutBtn.hidden = true;
});

checkoutWhatsAppBtn.addEventListener("click", () => {
  const seleccion = paymentMethods.querySelector('input[name="paymentMethod"]:checked');
  if (!seleccion || !carrito.length) return;

  const nombresPago = {
    movil: ["Pago móvil", ajustesTienda.pagos.movil],
    binance: ["Binance Pay", ajustesTienda.pagos.binance],
    paypal: ["PayPal", ajustesTienda.pagos.paypal],
    transferencia: ["Transferencia bancaria", ajustesTienda.pagos.transferencia]
  };
  const [nombrePago, datosPago] = nombresPago[seleccion.value];
  const lineasProductos = carrito.map((item) => {
    const producto = productos.find(
      (entry) => Number(entry.id) === Number(item.productId)
    );
    return producto
      ? `- ${producto.titulo} x${item.quantity}: $${(Number(producto.precio) * item.quantity).toFixed(2)}`
      : "";
  }).filter(Boolean);
  const total = carrito.reduce((suma, item) => {
    const producto = productos.find(
      (entry) => Number(entry.id) === Number(item.productId)
    );
    return suma + (producto ? Number(producto.precio) * item.quantity : 0);
  }, 0);
  const mensaje = encodeURIComponent(
    `Hola, quiero finalizar este pedido:\n${lineasProductos.join("\n")}\nTotal: $${total.toFixed(2)} USD\nMedio de pago elegido: ${nombrePago}${datosPago ? `\nDatos: ${datosPago}` : ""}`
  );
  window.open(`https://wa.me/${obtenerNumeroWhatsApp()}?text=${mensaje}`, "_blank", "noopener,noreferrer");
});

serviceRequestForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const datos = new FormData(serviceRequestForm);
  const tipoServicio = String(datos.get("serviceType") || "").trim();
  const detalles = String(datos.get("details") || "").trim();
  if (!tipoServicio) {
    serviceRequestStatus.dataset.state = "error";
    serviceRequestStatus.textContent = "Selecciona el servicio que necesitas.";
    serviceRequestStatus.focus();
    return;
  }
  if (detalles.length < 10) {
    serviceRequestStatus.dataset.state = "error";
    serviceRequestStatus.textContent = "Describe el problema o servicio con al menos 10 caracteres.";
    serviceRequestStatus.focus();
    return;
  }

  const numeroWhatsApp = obtenerNumeroWhatsApp();
  if (!/^\d{8,15}$/.test(numeroWhatsApp)) {
    serviceRequestStatus.dataset.state = "error";
    serviceRequestStatus.textContent = "No hay un número de WhatsApp válido configurado. Revísalo en Administrar productos.";
    serviceRequestStatus.focus();
    return;
  }

  const mensaje = encodeURIComponent(
    `Hola, quiero solicitar un servicio técnico.\n\nServicio: ${tipoServicio}\n\nDescripción del problema o servicio:\n${detalles}`
  );
  window.open(`https://wa.me/${numeroWhatsApp}?text=${mensaje}`, "_blank", "noopener,noreferrer");
  serviceRequestStatus.dataset.state = "success";
  serviceRequestStatus.textContent = "WhatsApp se abrió con tu solicitud lista. Pulsa Enviar allí para completar el pedido.";
});

assistantToggle.addEventListener("click", () => {
  cambiarAyudanteAbierto(assistantPanel.hidden);
});
assistantClose.addEventListener("click", () => {
  cambiarAyudanteAbierto(false);
  assistantToggle.focus();
});
assistantSuggestions.addEventListener("click", (event) => {
  const boton = event.target.closest("[data-assistant-question]");
  if (boton) enviarPreguntaAyudante(boton.dataset.assistantQuestion);
});
assistantForm.addEventListener("submit", (event) => {
  event.preventDefault();
  enviarPreguntaAyudante(assistantInput.value);
  assistantInput.value = "";
  assistantInput.focus();
});

closeModalBtn.addEventListener("click", cerrarDetalleProducto);

modalContent.addEventListener("click", (event) => {
  const miniatura = event.target.closest("[data-gallery-src]");
  if (!miniatura) return;
  const imagenPrincipal = document.getElementById("productDetailImage");
  imagenPrincipal.hidden = false;
  imagenPrincipal.closest(".product-detail__image-wrap").classList.remove("is-fallback");
  imagenPrincipal.parentElement.querySelector(".product-detail__image-fallback").hidden = true;
  imagenPrincipal.src = miniatura.dataset.gallerySrc;
  modalContent.querySelectorAll(".product-detail__thumbnail").forEach((boton) => {
    boton.classList.toggle("active", boton === miniatura);
  });
});

modalContent.addEventListener("error", (event) => {
  const imagen = event.target;
  if (!imagen.matches("#productDetailImage")) return;

  const contenedor = imagen.closest(".product-detail__image-wrap");
  imagen.hidden = true;
  contenedor.classList.add("is-fallback");
  contenedor.querySelector(".product-detail__image-fallback").hidden = false;
}, true);

modalContent.addEventListener("change", (event) => {
  const puntuacion = event.target.closest(".review-rating input");
  if (!puntuacion) return;

  const seleccionada = Number(puntuacion.value);
  puntuacion.closest(".review-rating").querySelectorAll(".review-rating__option").forEach((opcion) => {
    const valor = Number(opcion.querySelector("input").value);
    opcion.classList.toggle("is-selected", valor <= seleccionada);
  });
});

modalContent.addEventListener("submit", (event) => {
  const formulario = event.target.closest("[data-review-form]");
  if (!formulario) return;
  event.preventDefault();

  const estado = formulario.querySelector(".review-form__status");
  const datos = new FormData(formulario);
  const productoId = Number(formulario.dataset.reviewProductId);
  const producto = productos.find((item) => Number(item.id) === productoId);
  const calidad = Number(datos.get("qualityRating"));
  const atencion = Number(datos.get("attentionRating"));
  const calidadTexto = String(datos.get("qualityText") || "").trim();
  const atencionTexto = String(datos.get("attentionText") || "").trim();

  if (
    !producto ||
    !Number.isInteger(calidad) ||
    calidad < 1 ||
    calidad > 5 ||
    !Number.isInteger(atencion) ||
    atencion < 1 ||
    atencion > 5 ||
    !calidadTexto ||
    !atencionTexto
  ) {
    estado.textContent = "Completa las dos calificaciones y reseñas antes de publicar.";
    estado.focus();
    return;
  }

  const resena = {
    productId: productoId,
    name: String(datos.get("reviewerName") || "").trim(),
    qualityRating: calidad,
    qualityText: calidadTexto,
    attentionRating: atencion,
    attentionText: atencionTexto,
    date: new Date().toISOString()
  };
  resenas.unshift(resena);
  try {
    guardarResenas();
  } catch (error) {
    resenas.shift();
    console.error("No se pudo guardar la reseña:", error);
    estado.textContent = "No se pudo guardar la reseña en este dispositivo. Inténtalo de nuevo.";
    estado.focus();
    return;
  }

  const reviewsSection = formulario.closest(".reviews-section");
  if (reviewsSection) {
    reviewsSection.outerHTML = renderizarResenasProducto(producto, reviewsSection.open);
  }
  const calificacionTarjeta = document.querySelector(`[data-rating-product="${productoId}"]`);
  if (calificacionTarjeta) {
    calificacionTarjeta.outerHTML = renderizarCalificacionTarjeta(producto);
  }
  const nuevoEstado = modalContent.querySelector(".review-form__status");
  nuevoEstado.textContent = "¡Gracias! Tu reseña se guardó correctamente en este navegador.";
  nuevoEstado.focus();
});

productModal.addEventListener("click", (event) => {
  if (event.target === productModal) cerrarDetalleProducto();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && productModal.classList.contains("active")) {
    cerrarDetalleProducto();
  }
  if (event.key === "Escape" && cartDrawer.classList.contains("active")) {
    cerrarCarrito();
  }
  if (event.key === "Escape" && !assistantPanel.hidden) {
    cambiarAyudanteAbierto(false);
    assistantToggle.focus();
  }
});

async function actualizarTasaDiaria() {
  try {
    const tasa = await obtenerTasaOficial();
    tasaActual = tasa.promedio;
    try {
      guardarTasa(tasa);
    } catch (error) {
      console.error("No se pudo guardar la tasa oficial:", error);
    }

    exchangeRateInfo.textContent = `Tasa oficial BCV (${formatearFechaTasa(tasa.fechaActualizacion)}): ${formatearBolivares(tasaActual)} por USD.`;
    renderProductos();
  } catch (error) {
    console.error("No se pudo actualizar la tasa oficial:", error);
    exchangeRateInfo.textContent = tasaActual
      ? `No se pudo actualizar; se muestra la última tasa guardada: ${formatearBolivares(tasaActual)} por USD.`
      : "No se pudo consultar la tasa oficial del BCV. Los precios se muestran en USD.";
  }
}

async function iniciarTienda() {
  try {
    [productos, ajustesTienda] = await Promise.all([
      cargarProductos(),
      cargarAjustesTienda()
    ]);
    const tasaGuardada = cargarTasaGuardada();
    if (tasaGuardada) {
      tasaActual = tasaGuardada.promedio;
      exchangeRateInfo.textContent = `Última tasa guardada${tasaGuardada.fechaActualizacion ? ` (${formatearFechaTasa(tasaGuardada.fechaActualizacion)})` : ""}: ${formatearBolivares(tasaActual)} por USD.`;
    }
    renderProductos();
    mostrarCarrito();
    actualizarTasaDiaria();
  } catch (error) {
    console.error("No se pudo cargar la tienda:", error);
    resultsCount.textContent = `No se pudo cargar la tienda: ${error.message}`;
  }
}

iniciarTienda();