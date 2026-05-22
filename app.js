// ============================================================
//  app.js — Netflix clone con soporte de series y temporadas
// ============================================================

let videos = [];
let filtroCategoria = "Todos";
let busqueda = "";
let temporadaActiva = 1;   // Temporada seleccionada en la vista de detalle

// ---- Carga de datos ----------------------------------------
async function cargarVideos() {
  const res = await fetch("data.json");
  videos = await res.json();
  render();
}

// ---- Utilidades --------------------------------------------
function getVideoId(url) {
  const m = url.match(/(?:v=|youtu\.be\/)([^&?/]+)/);
  return m ? m[1] : "";
}

function getCategorias() {
  return ["Todos", ...new Set(videos.map(v => v.categoria))];
}

function filtrar() {
  let resultado = videos;
  if (filtroCategoria !== "Todos") {
    resultado = resultado.filter(v => v.categoria === filtroCategoria);
  }
  if (busqueda.trim()) {
    const q = busqueda.toLowerCase();
    resultado = resultado.filter(v => v.titulo.toLowerCase().includes(q));
  }
  return resultado;
}

// ---- Render principal (vista home) -------------------------
function render() {
  renderCategorias();
  renderContenido();
}

function renderCategorias() {
  const wrap = document.getElementById("categories");
  wrap.innerHTML = getCategorias()
    .map(c => `<button class="cat-btn${c === filtroCategoria ? " active" : ""}"
                 onclick="setCategoria('${c}')">${c}</button>`)
    .join("");
}

function renderContenido() {
  const content = document.getElementById("content");
  const items = filtrar();
// Si no hay resultados, mostrar mensaje y sugerencias
  if (!items.length) {
  const sugerencias = buscarSimilares(busqueda);
  const sugerenciasHTML = sugerencias.length
    ? `<div class="section">
        <div class="section-title">Quizás quisiste decir...</div>
        <div class="grid">${sugerencias.map(cardHTML).join("")}</div>
       </div>`
    : "";
  content.innerHTML = `
    <p class="no-results">No se encontró "${busqueda}".</p>
    ${sugerenciasHTML}`;
  return;
  }
  // Función para buscar títulos o categorías similares a la búsqueda
  function buscarSimilares(texto) {
  const palabras = texto.toLowerCase().split(" ").filter(p => p.length > 2);
  
  return videos.filter(v => {
    const titulo = v.titulo.toLowerCase();
    const cat = v.categoria.toLowerCase();
    return palabras.some(p => titulo.includes(p) || cat.includes(p));
  }).slice(0, 4); // máximo 4 sugerencias
  }

  // Vista por defecto: agrupar por categoría
  if (filtroCategoria === "Todos" && !busqueda.trim()) {
    const peliculas = videos.filter(v => v.tipo === "pelicula");
    const series    = videos.filter(v => v.tipo === "serie");
    let html = "";

    if (peliculas.length) {
      html += `<div class="section">
        <div class="section-title">Películas / Videos</div>
        <div class="grid">${peliculas.map(cardHTML).join("")}</div>
      </div>`;
    }
    if (series.length) {
      html += `<div class="section">
        <div class="section-title">Series</div>
        <div class="grid">${series.map(cardHTML).join("")}</div>
      </div>`;
    }
    content.innerHTML = html;

  } else {
    content.innerHTML = `
      <div class="section">
        <div class="section-title">Resultados (${items.length})</div>
        <div class="grid">${items.map(cardHTML).join("")}</div>
      </div>`;
  }
}

// HTML de una tarjeta (película o serie)
function cardHTML(v) {
  const extraBadge = v.tipo === "serie"
    ? `<div class="badge-serie">SERIE · ${v.temporadas.length} temp.</div>`
    : "";
  return `
    <div class="card" onclick="${v.tipo === 'serie' ? `abrirSerie(${v.id})` : `abrirModal(${v.id})`}">
      <img class="card-thumb" src="${v.thumb}" alt="${v.titulo}" loading="lazy">
      <div class="card-info">
        <div class="card-title">${v.titulo}</div>
        <div class="card-cat">${v.categoria}</div>
        ${extraBadge}
      </div>
    </div>`;
}

// ---- Vista de detalle de serie -----------------------------
function abrirSerie(id) {
  const serie = videos.find(v => v.id === id);
  if (!serie) return;

  temporadaActiva = serie.temporadas[0].numero;

  // Ocultar home, mostrar detalle
  document.getElementById("homeView").classList.add("hidden");
  const detalle = document.getElementById("detailView");
  detalle.classList.add("active");

  // Ocultar buscador y categorías mientras se ve la serie
  document.getElementById("categories").style.display = "none";
  document.querySelector(".search-wrap").style.display = "none";

  renderDetalle(serie);
}

function renderDetalle(serie) {
  const detalle = document.getElementById("detailView");

  const tabsHTML = serie.temporadas.map(t => `
    <button class="temp-btn${t.numero === temporadaActiva ? " active" : ""}"
      onclick="cambiarTemporada(${serie.id}, ${t.numero})">
      Temporada ${t.numero}${t.titulo ? ` — ${t.titulo}` : ""}
    </button>`).join("");

  const tempActual = serie.temporadas.find(t => t.numero === temporadaActiva);
  const episodiosHTML = tempActual.episodios.map(ep => `
    <div class="episodio-card" onclick="abrirEpisodio(${JSON.stringify(ep).replace(/"/g, '&quot;')})">
      <img class="ep-thumb" src="${ep.thumb}" alt="${ep.titulo}" loading="lazy">
      <div class="ep-info">
        <div class="ep-num">Episodio ${ep.numero}</div>
        <div class="ep-titulo">${ep.titulo}</div>
        <div class="ep-desc">${ep.descripcion}</div>
      </div>
      <div class="ep-play">▶</div>
    </div>`).join("");

  detalle.innerHTML = `
    <button class="btn-back" onclick="volverHome()">← Volver</button>

    <div class="detail-hero">
      <img class="detail-thumb" src="${serie.thumb}" alt="${serie.titulo}">
      <div class="detail-info">
        <div class="detail-badge">SERIE</div>
        <div class="detail-titulo">${serie.titulo}</div>
        <div class="detail-cat">${serie.categoria} · ${serie.temporadas.length} temporada${serie.temporadas.length > 1 ? "s" : ""}</div>
        <div class="detail-desc">${serie.descripcion}</div>
      </div>
    </div>

    <div class="temporadas-wrap">
      <div class="temporada-tabs">${tabsHTML}</div>
      <div class="episodios-lista">${episodiosHTML}</div>
    </div>`;
}

function cambiarTemporada(serieId, numTemporada) {
  const serie = videos.find(v => v.id === serieId);
  if (!serie) return;
  temporadaActiva = numTemporada;
  renderDetalle(serie);
}

function volverHome() {
  document.getElementById("detailView").classList.remove("active");
  document.getElementById("detailView").innerHTML = "";
  document.getElementById("homeView").classList.remove("hidden");
  document.getElementById("categories").style.display = "";
  document.querySelector(".search-wrap").style.display = "";
}

// ---- Abrir episodio en el reproductor ----------------------
function abrirEpisodio(ep) {
  // ep llega como objeto desde el onclick
  const vid = getVideoId(ep.url);
  document.getElementById("modalFrame").src =
    `https://www.youtube.com/embed/${vid}?autoplay=1`;
  document.getElementById("modalTitle").textContent = ep.titulo;
  document.getElementById("modalCat").textContent = `Episodio ${ep.numero}`;
  document.getElementById("modalDesc").textContent = ep.descripcion;
  document.getElementById("modalBg").classList.add("open");
}

// ---- Modal reproductor (películas) -------------------------
function abrirModal(id) {
  const v = videos.find(x => x.id === id);
  if (!v) return;
  const vid = getVideoId(v.url);
  document.getElementById("modalFrame").src =
    `https://www.youtube.com/embed/${vid}?autoplay=1`;
  document.getElementById("modalTitle").textContent = v.titulo;
  document.getElementById("modalCat").textContent = v.categoria;
  document.getElementById("modalDesc").textContent = v.descripcion;
  document.getElementById("modalBg").classList.add("open");
}

function cerrarModal() {
  document.getElementById("modalBg").classList.remove("open");
  document.getElementById("modalFrame").src = "";
}

// ---- Filtros -----------------------------------------------
function setCategoria(cat) {
  filtroCategoria = cat;
  render();
}

// ---- Event listeners ---------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("searchInput").addEventListener("input", e => {
    busqueda = e.target.value;
    render();
  });

  document.getElementById("modalClose").addEventListener("click", cerrarModal);

  document.getElementById("modalBg").addEventListener("click", e => {
    if (e.target === document.getElementById("modalBg")) cerrarModal();
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") cerrarModal();
  });

  // Logo lleva al home
  document.querySelector(".logo").addEventListener("click", volverHome);

  cargarVideos();
});
