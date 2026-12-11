const {
  cargarProductos,
  guardarProducto,
  eliminarProducto,
  cargarAjustesTienda,
  guardarAjustesTienda,
  cargarTasaGuardada,
  guardarTasa,
  obtenerTasaOficial,
  formatearBolivares,
  formatearFechaTasa,
  escaparHTML
} = window.MiTiendaCatalogo;
const supabaseClient = window.MiTiendaCatalogo.supabaseClient;
const productForm = document.getElementById("productForm");
const inventoryList = document.getElementById("inventoryList");
const inventoryCount = document.getElementById("inventoryCount");
const formMessage = document.getElementById("formMessage");
const dollarAmountInput = document.getElementById("dollarAmount");
const exchangeRateInput = document.getElementById("exchangeRate");
const exchangeRateStatus = document.getElementById("exchangeRateStatus");
const conversionResult = document.getElementById("conversionResult");
const refreshRateBtn = document.getElementById("refreshRateBtn");
const imageFileInput = document.getElementById("productImageFile");
const imagePreview = document.getElementById("imagePreview");
const storeSettingsForm = document.getElementById("storeSettingsForm");
const settingsMessage = document.getElementById("settingsMessage");
const formTitle = document.getElementById("addProductTitle");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const submitButton = productForm.querySelector('[type="submit"]');
const adminLoginSection = document.getElementById("adminLoginSection");
const adminLoginForm = document.getElementById("adminLoginForm");
const adminControls = document.getElementById("adminControls");
const adminLogoutBtn = document.getElementById("adminLogoutBtn");
const authMessage = document.getElementById("authMessage");
const MAX_IMAGE_SIZE = 500 * 1024;
const MAX_PRODUCT_IMAGES = 5;
let productImages = [];
let editingProductId = null;
let productosCargados = [];
let esAdministrador = false;

function renderImagePreviews() {
  imagePreview.innerHTML = productImages
    .map(
      (imagen, indice) => `
        <div class="inventory-gallery-preview__item">
          <img src="${escaparHTML(imagen)}" alt="Foto ${indice + 1} del producto" />
          <button type="button" data-remove-image="${indice}" aria-label="Quitar foto ${indice + 1}">×</button>
        </div>
      `
    )
    .join("");
}

function salirModoEdicion() {
  editingProductId = null;
  productForm.reset();
  productImages = [];
  renderImagePreviews();
  formTitle.textContent = "Agregar producto";
  submitButton.textContent = "Guardar producto";
  cancelEditBtn.hidden = true;
  formMessage.textContent = "";
}

function iniciarModoEdicion(id) {
  const producto = productosCargados.find((item) => Number(item.id) === Number(id));
  if (!producto) return;

  editingProductId = Number(id);
  productImages = Array.isArray(producto.imagenes) && producto.imagenes.length
    ? [...producto.imagenes]
    : producto.imagen
      ? [producto.imagen]
      : [];
  productForm.elements.titulo.value = producto.titulo || "";
  productForm.elements.precio.value = String(producto.precio || "");
  productForm.elements.categoria.value = String(producto.categoria || "");
  productForm.elements.condicion.value =
    producto.especificaciones && producto.especificaciones.Condición
      ? producto.especificaciones.Condición
      : "Nuevo";
  productForm.elements.descripcion.value =
    producto.descripcion ||
    (producto.especificaciones && producto.especificaciones.Descripción) ||
    "";

  productForm.elements.imagenes.value = "";
  renderImagePreviews();

  formTitle.textContent = "Modificar producto";
  submitButton.textContent = "Guardar modificaciones";
  cancelEditBtn.hidden = false;
  formMessage.textContent = "";
  document.querySelector("#adminControls .inventory-form-section").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
  productForm.elements.titulo.focus();
}

function obtenerTasa() {
  const tasa = Number(exchangeRateInput.value);
  return Number.isFinite(tasa) && tasa > 0 ? tasa : null;
}

function actualizarConversion() {
  const monto = Number(dollarAmountInput.value);
  const tasa = obtenerTasa();

  if (!dollarAmountInput.value.trim() || !Number.isFinite(monto) || monto < 0) {
    conversionResult.textContent = "Ingresa un monto válido en dólares.";
    return;
  }

  if (!tasa) {
    conversionResult.textContent = "La tasa oficial no está disponible para hacer la conversión.";
    return;
  }

  conversionResult.textContent = `$ ${monto.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })} USD = ${formatearBolivares(monto * tasa)}`;
}

async function mostrarProductos() {
  const productos = await cargarProductos();
  productosCargados = productos;
  const tasa = obtenerTasa();
  inventoryCount.textContent = `${productos.length} ${
    productos.length === 1 ? "producto" : "productos"
  }`;

  if (productos.length === 0) {
    inventoryList.innerHTML = '<p class="inventory-empty">Aún no hay productos disponibles.</p>';
    return;
  }

  inventoryList.innerHTML = productos
    .map((producto) => `
      <article class="inventory-item">
        ${
          (producto.imagenes && producto.imagenes[0]) || producto.imagen
            ? `<img class="inventory-item__image" src="${escaparHTML((producto.imagenes && producto.imagenes[0]) || producto.imagen)}" alt="${escaparHTML(producto.titulo)}" />`
            : ""
        }
        <div class="inventory-item__heading">
          <h3>${escaparHTML(producto.titulo)}</h3>
          <div class="inventory-item__prices">
            <strong>$ ${Number(producto.precio).toFixed(2)} USD</strong>
            ${tasa ? `<span>${formatearBolivares(Number(producto.precio) * tasa)}</span>` : ""}
          </div>
        </div>
        <p class="inventory-item__meta">
          ${escaparHTML(producto.categoria)} · ${escaparHTML(
            producto.especificaciones && producto.especificaciones.Condición
              ? producto.especificaciones.Condición
              : "Nuevo"
          )}
        </p>
        <p class="inventory-item__description">${escaparHTML(
          producto.descripcion || "Sin descripción adicional."
        )}</p>
        ${
          esAdministrador
            ? `<div class="inventory-item__actions">
                <button type="button" class="inventory-edit" data-edit-id="${Number(producto.id)}">Modificar</button>
                <button type="button" class="inventory-delete" data-delete-id="${Number(producto.id)}">Eliminar</button>
              </div>`
            : ""
        }
      </article>
    `)
    .join("");
}

async function actualizarTasaDiaria() {
  refreshRateBtn.disabled = true;
  exchangeRateStatus.textContent = "Consultando la tasa oficial del BCV...";

  try {
    const tasa = await obtenerTasaOficial();
    exchangeRateInput.value = String(tasa.promedio);

    try {
      guardarTasa(tasa);
      exchangeRateStatus.textContent = `Tasa oficial BCV del ${formatearFechaTasa(
        tasa.fechaActualizacion
      )}: ${formatearBolivares(tasa.promedio)} por USD.`;
    } catch (error) {
      console.error("No se pudo guardar la tasa oficial:", error);
      exchangeRateStatus.textContent = `Tasa BCV del ${formatearFechaTasa(
        tasa.fechaActualizacion
      )} cargada; no se pudo guardar en este navegador.`;
    }

    actualizarConversion();
    await mostrarProductos();
  } catch (error) {
    console.error("No se pudo consultar la tasa oficial:", error);
    try {
      const tasaGuardada = cargarTasaGuardada();
      if (tasaGuardada) {
        exchangeRateInput.value = String(tasaGuardada.promedio);
        exchangeRateStatus.textContent = `No se pudo actualizar; se usa la última tasa guardada${
          tasaGuardada.fechaActualizacion
            ? ` del ${formatearFechaTasa(tasaGuardada.fechaActualizacion)}`
            : ""
        }: ${formatearBolivares(tasaGuardada.promedio)} por USD.`;
      } else {
        exchangeRateStatus.textContent = "No se pudo consultar el BCV y no hay una tasa guardada.";
      }
    } catch (storageError) {
      console.error("No se pudo leer la tasa guardada:", storageError);
      exchangeRateStatus.textContent = "No se pudo consultar ni leer la tasa guardada.";
    }
    actualizarConversion();
    try {
      await mostrarProductos();
    } catch (storageError) {
      console.error("No se pudo cargar el inventario:", storageError);
      inventoryList.innerHTML = `<p class="inventory-empty">${escaparHTML(
        storageError.message
      )}</p>`;
    }
  } finally {
    refreshRateBtn.disabled = false;
  }
}

function leerImagenComoDataURL(archivo) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => {
      if (typeof lector.result === "string") {
        resolve(lector.result);
      } else {
        reject(new Error("No se pudo leer el archivo de imagen."));
      }
    };
    lector.onerror = () => {
      reject(lector.error || new Error("No se pudo leer el archivo de imagen."));
    };
    lector.readAsDataURL(archivo);
  });
}

imageFileInput.addEventListener("change", async () => {
  const archivos = Array.from(imageFileInput.files);
  imageFileInput.value = "";
  formMessage.textContent = "";

  if (!archivos.length) return;
  if (productImages.length + archivos.length > MAX_PRODUCT_IMAGES) {
    formMessage.textContent = `Puedes guardar hasta ${MAX_PRODUCT_IMAGES} fotos por producto.`;
    return;
  }
  if (archivos.some((archivo) =>
    !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(archivo.type)
  )) {
    formMessage.textContent = "Selecciona un archivo de imagen válido.";
    return;
  }
  if (archivos.some((archivo) => archivo.size > MAX_IMAGE_SIZE)) {
    formMessage.textContent = "Cada imagen debe pesar 500 KB o menos.";
    return;
  }

  try {
    submitButton.disabled = true;
    const imagenesNuevas = await Promise.all(archivos.map(leerImagenComoDataURL));
    productImages.push(...imagenesNuevas);
    renderImagePreviews();
  } catch (error) {
    console.error("No se pudo leer la imagen:", error);
    formMessage.textContent = "No se pudieron abrir todas las imágenes seleccionadas.";
  } finally {
    submitButton.disabled = false;
  }
});

imagePreview.addEventListener("click", (event) => {
  const botonQuitar = event.target.closest("[data-remove-image]");
  if (!botonQuitar) return;
  productImages.splice(Number(botonQuitar.dataset.removeImage), 1);
  renderImagePreviews();
});

productForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!esAdministrador) return;
  formMessage.textContent = "";
  const datos = new FormData(productForm);
  const precio = Number(datos.get("precio"));
  const imagenesURL = String(datos.get("imagenes"))
    .split(/\r?\n/)
    .map((url) => url.trim())
    .filter(Boolean);

  if (!Number.isFinite(precio) || precio <= 0) {
    formMessage.textContent = "Escribe un precio mayor que cero.";
    return;
  }

  if (imagenesURL.length + productImages.length > MAX_PRODUCT_IMAGES) {
    formMessage.textContent = `Puedes guardar hasta ${MAX_PRODUCT_IMAGES} fotos por producto.`;
    return;
  }

  for (const imagenURL of imagenesURL) {
    try {
      const url = new URL(imagenURL);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new Error("El enlace de imagen debe comenzar con http o https.");
      }
    } catch (error) {
      formMessage.textContent = error.message || "Revisa los enlaces de imagen.";
      return;
    }
  }

  const titulo = String(datos.get("titulo")).trim();
  const descripcion = String(datos.get("descripcion")).trim();
  if (!titulo || !descripcion) {
    formMessage.textContent = "Completa el nombre y la descripción del producto.";
    return;
  }

  try {
    if (editingProductId !== null) {
      const productoActual = productosCargados.find(
        (producto) => Number(producto.id) === editingProductId
      );
      if (!productoActual) {
        formMessage.textContent = "El producto ya no existe.";
        salirModoEdicion();
        await mostrarProductos();
        return;
      }

      const imagenes = [...new Set([...productImages, ...imagenesURL])];
      const especificaciones = {
        ...(productoActual.especificaciones || {}),
        Condición: String(datos.get("condicion")),
        Descripción: descripcion
      };

      await guardarProducto({
        ...productoActual,
        titulo,
        precio,
        categoria: String(datos.get("categoria")),
        imagen: imagenes[0] || "",
        imagenes,
        descripcion,
        especificaciones
      });
      salirModoEdicion();
      formMessage.textContent = "Producto modificado correctamente.";
    } else {
      const imagenes = [...new Set([...productImages, ...imagenesURL])];
      const nuevoProducto = {
        titulo,
        precio,
        categoria: String(datos.get("categoria")),
        envioGratis: false,
        imagen: imagenes[0] || "",
        imagenes,
        descripcion,
        especificaciones: {
          Condición: String(datos.get("condicion")),
          Descripción: descripcion
        }
      };

      await guardarProducto(nuevoProducto);
      productForm.reset();
      productImages = [];
      renderImagePreviews();
      formMessage.textContent = "Producto agregado correctamente.";
    }
    await mostrarProductos();
  } catch (error) {
    console.error("No se pudo guardar el producto:", error);
    formMessage.textContent = `No se pudo guardar el producto: ${error.message}`;
  }
});

inventoryList.addEventListener("click", async (event) => {
  const botonModificar = event.target.closest("[data-edit-id]");
  const botonEliminar = event.target.closest("[data-delete-id]");

  if (botonModificar) {
    if (!esAdministrador) return;
    iniciarModoEdicion(botonModificar.dataset.editId);
    return;
  }

  if (botonEliminar) {
    if (!esAdministrador) return;
    const id = Number(botonEliminar.dataset.deleteId);
    const producto = productosCargados.find((item) => Number(item.id) === id);
    if (!producto) return;

    if (!window.confirm(`¿Eliminar "${producto.titulo}" del catálogo?`)) return;

    try {
      await eliminarProducto(id);
      if (editingProductId === id) salirModoEdicion();
      formMessage.textContent = "Producto eliminado correctamente.";
      await mostrarProductos();
    } catch (error) {
      console.error("No se pudo eliminar el producto:", error);
      formMessage.textContent = `No se pudo eliminar el producto: ${error.message}`;
    }
  }
});

cancelEditBtn.addEventListener("click", salirModoEdicion);

async function cargarAjustesEnFormulario() {
  const ajustes = await cargarAjustesTienda();
  storeSettingsForm.elements.whatsapp.value = ajustes.whatsapp;
  storeSettingsForm.elements.facebook.value = ajustes.facebook;
  storeSettingsForm.elements.pagoMovil.value = ajustes.pagos.movil;
  storeSettingsForm.elements.binance.value = ajustes.pagos.binance;
  storeSettingsForm.elements.paypal.value = ajustes.pagos.paypal;
  storeSettingsForm.elements.transferencia.value = ajustes.pagos.transferencia;
}

storeSettingsForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!esAdministrador) return;
  settingsMessage.textContent = "";
  const datos = new FormData(storeSettingsForm);
  const whatsapp = String(datos.get("whatsapp")).replace(/\D/g, "");
  const facebook = String(datos.get("facebook")).trim();

  if (whatsapp.length < 8 || whatsapp.length > 15) {
    settingsMessage.textContent = "Escribe un número de WhatsApp válido con código de país.";
    return;
  }

  if (facebook) {
    try {
      const url = new URL(facebook);
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        throw new Error("El enlace de Facebook debe comenzar con http o https.");
      }
    } catch (error) {
      settingsMessage.textContent = error.message || "Escribe un enlace de Facebook válido.";
      return;
    }
  }

  try {
    await guardarAjustesTienda({
      whatsapp,
      facebook,
      pagos: {
        movil: String(datos.get("pagoMovil")).trim(),
        binance: String(datos.get("binance")).trim(),
        paypal: String(datos.get("paypal")).trim(),
        transferencia: String(datos.get("transferencia")).trim()
      }
    });
    settingsMessage.textContent = "Contactos y medios de pago guardados.";
  } catch (error) {
    console.error("No se pudieron guardar los datos de contacto y pago:", error);
    settingsMessage.textContent = `No se pudieron guardar los datos: ${error.message}`;
  }
});

async function aplicarSesionAdmin(session) {
  const metadata = session && session.user && session.user.app_metadata;
  esAdministrador = Boolean(metadata && metadata.role === "admin");
  adminLoginSection.hidden = esAdministrador;
  adminControls.hidden = !esAdministrador;

  if (esAdministrador) {
    authMessage.textContent = "";
    try {
      await cargarAjustesEnFormulario();
    } catch (error) {
      console.error("No se pudieron cargar los datos de contacto y pago:", error);
      settingsMessage.textContent = error.message;
    }
  }

  try {
    await mostrarProductos();
  } catch (error) {
    console.error("No se pudo cargar el inventario:", error);
    inventoryList.innerHTML = `<p class="inventory-empty">${escaparHTML(error.message)}</p>`;
  }
}

adminLoginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  authMessage.textContent = "";

  if (!supabaseClient) {
    authMessage.textContent =
      "Completa primero la URL y la clave pública de Supabase en supabase-config.js.";
    return;
  }

  const button = adminLoginForm.querySelector('[type="submit"]');
  const datos = new FormData(adminLoginForm);
  button.disabled = true;
  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: String(datos.get("email")).trim(),
      password: String(datos.get("password"))
    });
    if (error) throw error;

    if (!data.user.app_metadata || data.user.app_metadata.role !== "admin") {
      await supabaseClient.auth.signOut();
      authMessage.textContent = "Esta cuenta no tiene permisos de administrador.";
      return;
    }

    adminLoginForm.reset();
    await aplicarSesionAdmin(data.session);
  } catch (error) {
    console.error("No se pudo iniciar sesión:", error);
    authMessage.textContent = `No se pudo iniciar sesión: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});

adminLogoutBtn.addEventListener("click", async () => {
  if (!supabaseClient) return;
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw error;
    esAdministrador = false;
    adminControls.hidden = true;
    adminLoginSection.hidden = false;
    authMessage.textContent = "Sesión cerrada.";
    await mostrarProductos();
  } catch (error) {
    console.error("No se pudo cerrar sesión:", error);
    authMessage.textContent = `No se pudo cerrar sesión: ${error.message}`;
  }
});

dollarAmountInput.addEventListener("input", actualizarConversion);
refreshRateBtn.addEventListener("click", actualizarTasaDiaria);

try {
  const tasaGuardada = cargarTasaGuardada();
  if (tasaGuardada) {
    exchangeRateInput.value = String(tasaGuardada.promedio);
    exchangeRateStatus.textContent = `Última tasa guardada${
      tasaGuardada.fechaActualizacion
        ? ` del ${formatearFechaTasa(tasaGuardada.fechaActualizacion)}`
        : ""
    }: ${formatearBolivares(tasaGuardada.promedio)} por USD.`;
  }
} catch (error) {
  console.error("No se pudo leer la tasa guardada:", error);
  exchangeRateStatus.textContent = "La tasa guardada no es válida; se consultará el BCV.";
}

async function iniciarAdministracion() {
  if (!supabaseClient) {
    authMessage.textContent =
      "Supabase no está configurado. Completa supabase-config.js para habilitar la tienda y el acceso administrador.";
    inventoryList.innerHTML =
      '<p class="inventory-empty">Configura la conexión segura de Supabase para cargar el inventario.</p>';
    return;
  }

  try {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    const metadata = data.session && data.session.user.app_metadata;
    if (data.session && (!metadata || metadata.role !== "admin")) {
      await supabaseClient.auth.signOut();
      authMessage.textContent = "Esta cuenta no tiene permisos de administrador.";
    }
    await aplicarSesionAdmin(
      data.session && metadata && metadata.role === "admin"
        ? data.session
        : null
    );
    supabaseClient.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        esAdministrador = false;
        adminControls.hidden = true;
        adminLoginSection.hidden = false;
        mostrarProductos().catch((error) => {
          console.error("No se pudo actualizar el inventario:", error);
        });
      }
    });
  } catch (error) {
    console.error("No se pudo verificar la sesión de administrador:", error);
    authMessage.textContent = `No se pudo verificar la sesión: ${error.message}`;
  }
}

iniciarAdministracion();
actualizarConversion();
actualizarTasaDiaria();
