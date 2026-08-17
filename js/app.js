/*
  ============================================================
  Proyecto Final: E-commerce con FakeStore API + Bulma CSS
  Archivo: js/app.js
  ============================================================
  Toda la lógica de la tienda: estado global, consumo de la API
  de FakeStore, filtros, carrito, cálculos y notificaciones.
  Las funciones declaradas con function nombre() {} están
  disponibles en todo el archivo sin importar el orden gracias
  al "hoisting" de JavaScript.
*/


/* ============================================================
   COMPONENTE 3 — ESTADO GLOBAL
   ============================================================ */

/* PASO 7 — Constantes y variables de estado
   const para valores que nunca cambian; let para el estado
   que sí cambia con el tiempo. */
const API_URL = "https://fakestoreapi.com";
const STORAGE_KEY = "astroshop-carrito";
const ISV_TASA = 0.15; // Impuesto Sobre Ventas: 15%

let productos = []; // Todos los productos traídos de la API
let carrito = []; // Items actualmente en el carrito


/* PASO 8 — calcularTotales()
   Suma precio × cantidad de cada item (Subtotal), calcula el
   15% de impuesto (ISV) y los suma (Total). */
function calcularTotales() {
  const subtotal = carrito.reduce(
    (acumulado, item) => acumulado + item.price * item.cantidad,
    0
  );
  const isv = subtotal * ISV_TASA;
  const total = subtotal + isv;
  return { subtotal, isv, total };
}


/* ============================================================
   COMPONENTE 4 — NAVBAR
   ============================================================ */

/* PASO 16 — Alto dinámico de la navbar: ajustarOffsetNavbar()
   Mide el alto real de la navbar y lo guarda en
   --navbar-height, para que el padding-top del body sea
   siempre exacto — incluso con el menú móvil abierto. */
function ajustarOffsetNavbar() {
  const alturaNavbar = document.getElementById("navbar").offsetHeight;
  document.documentElement.style.setProperty("--navbar-height", `${alturaNavbar}px`);
}

window.addEventListener("resize", ajustarOffsetNavbar);
ajustarOffsetNavbar();


/* PASO 17 — Abrir/cerrar el menú móvil
   Alterna la clase is-active (así Bulma sabe que debe mostrar
   el menú) y vuelve a medir el alto de la navbar. */
const navbarBurger = document.getElementById("navbarBurger");
const navbarMenu = document.getElementById("navbarMenu");

navbarBurger.addEventListener("click", () => {
  const abierto = navbarMenu.classList.toggle("is-active");
  navbarBurger.classList.toggle("is-active", abierto);
  navbarBurger.setAttribute("aria-expanded", abierto);
  requestAnimationFrame(ajustarOffsetNavbar);
});


/* ============================================================
   COMPONENTE 6 — TARJETA DE PRODUCTO
   ============================================================ */

/* PASO 24 — generarEstrellas()
   Recibe un número como 4.7 y devuelve 5 íconos de estrella
   (llenos o vacíos), redondeando con Math.round(). */
function generarEstrellas(rate) {
  const estrellasLlenas = Math.round(rate);
  let html = "";
  for (let i = 1; i <= 5; i++) {
    html += i <= estrellasLlenas
      ? '<i class="fas fa-star"></i>'
      : '<i class="far fa-star"></i>';
  }
  return html;
}


/* PASO 25 — construirTarjetaProducto()
   Recibe un objeto producto y devuelve el HTML de una tarjeta
   con los datos reales insertados. */
function construirTarjetaProducto(producto) {
  return `
    <div class="column is-6-tablet is-4-desktop">
      <div class="card product-card">
        <div class="card-image">
          <figure class="image is-square">
            <img src="${producto.image}" alt="${producto.title}" loading="lazy" />
          </figure>
          <span class="tag category-badge">${producto.category}</span>
        </div>
        <div class="card-content">
          <p class="product-title">${producto.title}</p>
          <div class="rating">
            <span class="stars">${generarEstrellas(producto.rating.rate)}</span>
            <span class="is-size-7 has-text-grey">(${producto.rating.count})</span>
          </div>
          <p class="price">$${producto.price.toFixed(2)}</p>
        </div>
        <footer class="card-footer">
          <button class="button is-fullwidth btn-agregar" data-id="${producto.id}">
            <span class="icon"><i class="fas fa-cart-plus"></i></span>
            <span>Agregar</span>
          </button>
        </footer>
      </div>
    </div>`;
}


/* ============================================================
   COMPONENTE 7 — GRID DE PRODUCTOS Y FILTRO
   ============================================================ */

/* PASO 28 — mostrarSkeletons()
   Mientras esperamos la respuesta de la API, pinta 6 "tarjetas
   fantasma" animadas en vez de dejar la pantalla en blanco. */
function mostrarSkeletons(cantidad = 6) {
  const grid = document.getElementById("productsGrid");
  let html = "";
  for (let i = 0; i < cantidad; i++) {
    html += `
      <div class="column is-6-tablet is-4-desktop">
        <div class="skeleton-card">
          <div class="skeleton-block" style="height:180px;"></div>
          <div class="skeleton-block" style="height:14px; width:80%;"></div>
          <div class="skeleton-block" style="height:14px; width:40%;"></div>
        </div>
      </div>`;
  }
  grid.innerHTML = html;
}


/* PASO 29 — cargarProductos()
   Pide los productos a la API. response.ok no lo verifica
   fetch solo: hay que revisarlo a mano. Si algo falla, el
   catch avisa al usuario en vez de dejar la pantalla congelada. */
async function cargarProductos() {
  try {
    mostrarSkeletons();
    const response = await fetch(`${API_URL}/products`);
    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }
    productos = await response.json();
    renderizarProductos(productos);
  } catch (error) {
    console.error("Error al cargar productos:", error);
    document.getElementById("productsGrid").innerHTML = `
      <div class="column is-12 has-text-centered py-6">
        <p class="has-text-danger">No pudimos cargar los productos.</p>
      </div>`;
  }
}


/* PASO 30 — cargarCategorias()
   Llena dinámicamente el <select> de categorías con los datos
   del endpoint /products/categories. */
async function cargarCategorias() {
  try {
    const response = await fetch(`${API_URL}/products/categories`);
    const categorias = await response.json();
    const select = document.getElementById("categoryFilter");
    categorias.forEach((categoria) => {
      const option = document.createElement("option");
      option.value = categoria;
      option.textContent = categoria;
      select.appendChild(option);
    });
  } catch (error) {
    console.error("Error al cargar categorías:", error);
  }
}


/* PASO 31 — renderizarProductos()
   Convierte cada producto en HTML, los une con .join("") y
   conecta el botón "Agregar" de cada tarjeta. Si la lista
   viene vacía, muestra el estado "sin resultados". */
function renderizarProductos(lista) {
  const grid = document.getElementById("productsGrid");
  if (lista.length === 0) {
    grid.innerHTML = `
      <div class="column is-12 has-text-centered py-6">
        <p class="has-text-grey">No encontramos productos con ese criterio.</p>
      </div>`;
    return;
  }
  grid.innerHTML = lista.map(construirTarjetaProducto).join("");
  document.querySelectorAll(".btn-agregar").forEach((boton) => {
    boton.addEventListener("click", () => {
      agregarAlCarrito(Number(boton.dataset.id));
    });
  });
}


/* PASO 32 — Filtro por categoría y buscador: aplicarFiltros()
   Combina categoría y texto de búsqueda al mismo tiempo,
   filtrando el array productos con .filter(). */
function aplicarFiltros() {
  const categoria = document.getElementById("categoryFilter").value;
  const busqueda = document.getElementById("searchInput").value.toLowerCase().trim();

  let resultado = productos;

  if (categoria !== "all") {
    resultado = resultado.filter((p) => p.category === categoria);
  }
  if (busqueda !== "") {
    resultado = resultado.filter((p) => p.title.toLowerCase().includes(busqueda));
  }

  renderizarProductos(resultado);
}

document.getElementById("categoryFilter").addEventListener("change", aplicarFiltros);
document.getElementById("searchInput").addEventListener("input", aplicarFiltros);


/* ============================================================
   COMPONENTE 8 — PANEL DEL CARRITO
   ============================================================ */

/* PASO 44 — Guardar y cargar el carrito en LocalStorage
   LocalStorage solo guarda strings, por eso convertimos a
   formato JSON con JSON.stringify / JSON.parse. */
function cargarCarrito() {
  const datosGuardados = localStorage.getItem(STORAGE_KEY);
  return datosGuardados ? JSON.parse(datosGuardados) : [];
}

function guardarCarrito() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(carrito));
}


/* PASO 45 — Agregar al carrito: agregarAlCarrito()
   Si el producto ya está en el carrito, solo suma 1 a su
   cantidad; si no, lo agrega con cantidad: 1. */
function agregarAlCarrito(id) {
  const producto = productos.find((p) => p.id === id);
  const itemExistente = carrito.find((item) => item.id === id);

  if (itemExistente) {
    itemExistente.cantidad++;
  } else {
    carrito.push({ ...producto, cantidad: 1 });
  }

  guardarCarrito();
  renderizarCarrito();
  mostrarNotificacion(`${producto.title} agregado al carrito ✅`);
}


/* PASO 46 — Eliminar y cambiar cantidad
   cambiarCantidad recibe 1 (botón +) o -1 (botón -);
   Math.max(1, ...) asegura que nunca baje de 1 unidad. */
function eliminarDelCarrito(id) {
  carrito = carrito.filter((item) => item.id !== id);
  guardarCarrito();
  renderizarCarrito();
}

function cambiarCantidad(id, delta) {
  const item = carrito.find((i) => i.id === id);
  if (!item) return;
  item.cantidad = Math.max(1, item.cantidad + delta);
  guardarCarrito();
  renderizarCarrito();
}


/* PASO 47 — construirItemCarrito()
   Igual que construirTarjetaProducto(), pero para un item del
   carrito: recibe el objeto y devuelve su HTML. */
function construirItemCarrito(item) {
  return `
    <div class="cart-item">
      <img src="${item.image}" alt="${item.title}" class="cart-item-img" />
      <div class="cart-item-info">
        <span class="item-name">${item.title}</span>
        <span class="is-size-7 has-text-grey">$${item.price.toFixed(2)} c/u</span>
        <div class="qty-control">
          <button class="qty-btn btn-restar" data-id="${item.id}">−</button>
          <span class="qty-value">${item.cantidad}</span>
          <button class="qty-btn btn-sumar" data-id="${item.id}">+</button>
        </div>
      </div>
      <span class="has-text-weight-semibold cart-total">
        $${(item.price * item.cantidad).toFixed(2)}
      </span>
      <button class="delete is-small btn-eliminar-item" data-id="${item.id}"></button>
    </div>`;
}


/* PASO 48 — renderizarItemsCarrito()
   Construye el HTML de cada item, lo inyecta y conecta los 3
   tipos de botones (eliminar, sumar, restar). */
function renderizarItemsCarrito() {
  const contenedor = document.getElementById("cartItems");

  if (carrito.length === 0) {
    contenedor.innerHTML = `
      <div class="has-text-centered py-6">
        <p class="has-text-grey">Tu carrito está vacío</p>
      </div>`;
    return;
  }

  contenedor.innerHTML = carrito.map(construirItemCarrito).join("");

  document.querySelectorAll(".btn-eliminar-item").forEach((boton) => {
    boton.addEventListener("click", () => eliminarDelCarrito(Number(boton.dataset.id)));
  });
  document.querySelectorAll(".btn-sumar").forEach((boton) => {
    boton.addEventListener("click", () => cambiarCantidad(Number(boton.dataset.id), 1));
  });
  document.querySelectorAll(".btn-restar").forEach((boton) => {
    boton.addEventListener("click", () => cambiarCantidad(Number(boton.dataset.id), -1));
  });
}


/* PASO 49 — actualizarResumenCarrito()
   Usa calcularTotales() para pintar Subtotal/ISV/Total, y
   actualiza el badge del navbar con la cantidad total. */
function actualizarResumenCarrito() {
  const { subtotal, isv, total } = calcularTotales();

  document.getElementById("cartSubtotal").textContent = `$${subtotal.toFixed(2)}`;
  document.getElementById("cartISV").textContent = `$${isv.toFixed(2)}`;
  document.getElementById("cartTotal").textContent = `$${total.toFixed(2)}`;

  const totalItems = carrito.reduce((acumulado, item) => acumulado + item.cantidad, 0);
  document.getElementById("cartCount").textContent = totalItems;
}


/* PASO 50 — renderizarCarrito() (orquestador)
   Une los dos pasos anteriores en una sola función. */
function renderizarCarrito() {
  renderizarItemsCarrito();
  actualizarResumenCarrito();
}


/* PASO 51 — Vaciar el carrito */
document.getElementById("btnClearCart").addEventListener("click", () => {
  if (carrito.length === 0) return;
  const confirmar = confirm("¿Seguro que quieres vaciar el carrito?");
  if (confirmar) {
    carrito = [];
    guardarCarrito();
    renderizarCarrito();
  }
});


/* PASO 52 — Finalizar compra */
document.getElementById("btnCheckout").addEventListener("click", () => {
  if (carrito.length === 0) {
    mostrarNotificacion("Tu carrito está vacío 🛒");
    return;
  }
  const { total } = calcularTotales();
  mostrarNotificacion(`¡Compra por $${total.toFixed(2)} confirmada! Gracias por tu compra 🎉`);
  carrito = [];
  guardarCarrito();
  renderizarCarrito();
});


/* PASO 53 — Abrir y cerrar el carrito deslizable
   Conecta los 3 disparadores (botón abrir, botón cerrar, clic
   en el fondo oscuro) con las clases is-active del CSS. */
const btnOpenCart = document.getElementById("btnOpenCart");
const btnCloseCart = document.getElementById("btnCloseCart");
const cartPanel = document.getElementById("cartPanel");
const cartOverlay = document.getElementById("cartOverlay");

function abrirCarrito() {
  cartPanel.classList.add("is-active");
  cartOverlay.classList.add("is-active");
  document.body.classList.add("no-scroll");
}

function cerrarCarrito() {
  cartPanel.classList.remove("is-active");
  cartOverlay.classList.remove("is-active");
  document.body.classList.remove("no-scroll");
}

btnOpenCart.addEventListener("click", abrirCarrito);
btnCloseCart.addEventListener("click", cerrarCarrito);
cartOverlay.addEventListener("click", cerrarCarrito);


/* ============================================================
   COMPONENTE 9 — FOOTER Y NOTIFICACIONES
   ============================================================ */

/* PASO 58 — mostrarNotificacion()
   Crea una notificación tipo "toast", la agrega a la pantalla
   y la borra sola 2.5 segundos después. Reemplaza a alert(). */
function mostrarNotificacion(mensaje) {
  const contenedor = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = "notification is-success toast";
  toast.textContent = mensaje;
  contenedor.appendChild(toast);
  setTimeout(() => toast.remove(), 2500);
}


/* ============================================================
   COMPONENTE 10 — ARRANQUE DE LA APLICACIÓN
   ============================================================ */

/* PASO 59 — iniciarApp() (siempre al final del archivo)
   Primero recupera el carrito guardado (instantáneo, es local)
   y lo pinta; después pide productos y categorías a la API. */
function iniciarApp() {
  carrito = cargarCarrito();
  renderizarCarrito();
  cargarProductos();
  cargarCategorias();
}

iniciarApp();
