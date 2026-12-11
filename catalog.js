(function () {
  const RATE_STORAGE_KEY = "mitienda-tasa-cambio";
  const RATE_API_URL = "https://ve.dolarapi.com/v1/dolares/oficial";
  const config = window.MiTiendaConfig || {};
  function esClavePublica(clave) {
    if (typeof clave !== "string" || clave.length < 20 || clave.startsWith("sb_secret_")) {
      return false;
    }

    const partes = clave.split(".");
    if (partes.length === 3) {
      try {
        const base64 = partes[1].replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(window.atob(base64));
        return payload.role === "anon";
      } catch {
        return false;
      }
    }

    return clave.startsWith("sb_publishable_");
  }

  const supabaseClient =
    window.supabase &&
    typeof config.url === "string" &&
    config.url.startsWith("https://") &&
    esClavePublica(config.anonKey)
      ? window.supabase.createClient(config.url, config.anonKey)
      : null;
  function obtenerClienteSupabase() {
    if (!supabaseClient) {
      throw new Error(
        "Supabase no está configurado. Completa la URL y la clave pública en supabase-config.js."
      );
    }
    return supabaseClient;
  }

  async function cargarProductos() {
    const { data, error } = await obtenerClienteSupabase()
      .from("mitienda_products")
      .select("id, data")
      .order("id");
    if (error) throw new Error(`No se pudo cargar el catálogo: ${error.message}`);
    return data.map((fila) => ({ ...fila.data, id: Number(fila.id) }));
  }

  async function guardarProducto(producto) {
    const cliente = obtenerClienteSupabase();
    const { id, ...datos } = producto;
    const consulta = id
      ? cliente.from("mitienda_products").update({ data: datos }).eq("id", id)
      : cliente.from("mitienda_products").insert({ data: datos });
    const { data, error } = await consulta.select("id, data").single();
    if (error) throw new Error(`No se pudo guardar el producto: ${error.message}`);
    return { ...data.data, id: Number(data.id) };
  }

  async function eliminarProducto(id) {
    const { data, error } = await obtenerClienteSupabase()
      .from("mitienda_products")
      .delete()
      .eq("id", id)
      .select("id")
      .single();
    if (error) throw new Error(`No se pudo eliminar el producto: ${error.message}`);
    return data;
  }

  async function cargarAjustesTienda() {
    const { data, error } = await obtenerClienteSupabase()
      .from("mitienda_store_settings")
      .select("data")
      .eq("id", "main")
      .single();
    if (error) throw new Error(`No se pudieron cargar los ajustes de la tienda: ${error.message}`);
    return data.data;
  }

  async function guardarAjustesTienda(ajustes) {
    const { error } = await obtenerClienteSupabase()
      .from("mitienda_store_settings")
      .upsert({ id: "main", data: ajustes })
      .select("id")
      .single();
    if (error) throw new Error(`No se pudieron guardar los ajustes de la tienda: ${error.message}`);
  }

  function cargarTasaGuardada() {
    const guardada = localStorage.getItem(RATE_STORAGE_KEY);
    if (guardada === null) return null;

    const datos = JSON.parse(guardada);
    const promedio = typeof datos === "number" ? datos : Number(datos.promedio);
    if (!Number.isFinite(promedio) || promedio <= 0) {
      throw new Error("La tasa guardada no tiene un formato válido.");
    }

    return {
      promedio,
      fechaActualizacion: typeof datos === "object" ? datos.fechaActualizacion : "",
      fuente: typeof datos === "object" ? datos.fuente : "guardada"
    };
  }

  function guardarTasa(tasa) {
    localStorage.setItem(RATE_STORAGE_KEY, JSON.stringify(tasa));
  }

  async function obtenerTasaOficial() {
    const respuesta = await fetch(RATE_API_URL, { cache: "no-store" });
    if (!respuesta.ok) {
      throw new Error(`La consulta de tasa respondió HTTP ${respuesta.status}.`);
    }

    const datos = await respuesta.json();
    if (
      !Number.isFinite(datos.promedio) ||
      datos.promedio <= 0 ||
      !datos.fechaActualizacion ||
      Number.isNaN(Date.parse(datos.fechaActualizacion))
    ) {
      throw new Error("La respuesta de la tasa oficial no es válida.");
    }

    return {
      promedio: datos.promedio,
      fechaActualizacion: datos.fechaActualizacion,
      fuente: "BCV"
    };
  }

  function formatearBolivares(monto) {
    return `Bs. ${monto.toLocaleString("es-VE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  function formatearFechaTasa(fecha) {
    if (!fecha) return "fecha no disponible";
    return new Date(fecha).toLocaleDateString("es-VE", {
      timeZone: "America/Caracas",
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    });
  }

  function escaparHTML(valor) {
    return String(valor).replace(/[&<>"']/g, (caracter) => {
      const entidades = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      };
      return entidades[caracter];
    });
  }

  window.MiTiendaCatalogo = {
    supabaseClient,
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
  };
})();
