// js/main.js
document.addEventListener("DOMContentLoaded", () => {
  // ---------- Elementos del DOM ----------
  const navItems = document.querySelectorAll(".nav-item[data-tab]");
  const tabPanels = document.querySelectorAll(".tab-panel");
  const breadcrumbCurrent = document.getElementById("breadcrumb-current");
  const hamburger = document.getElementById("hamburger");
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebar-overlay");
  const mainContent = document.querySelector(".main-content");

  // También permitir que los botones con data-tab (hero, cards) activen pestañas
  const dataTabButtons = document.querySelectorAll("[data-tab]");

  // ---------- Funciones de cambio de pestaña ----------
  function switchTab(tabId) {
    // Ocultar todos los paneles
    tabPanels.forEach(panel => {
      panel.classList.remove("active");
    });

    // Mostrar el panel seleccionado
    const activePanel = document.getElementById(`tab-${tabId}`);
    if (activePanel) {
      activePanel.classList.add("active");
    } else {
      console.warn(`No se encontró el panel con id tab-${tabId}`);
      return;
    }

    // Actualizar breadcrumb
    let label = "";
    const activeNav = document.querySelector(`.nav-item[data-tab="${tabId}"]`);
    if (activeNav) {
      label = activeNav.querySelector(".nav-label")?.innerText || tabId;
    } else {
      // Si es Inicio u otra pestaña sin nav-item
      label = tabId === "inicio" ? "Inicio" : tabId;
    }
    if (breadcrumbCurrent) breadcrumbCurrent.innerText = label;

    // Actualizar clase 'active' en la navegación lateral
    navItems.forEach(item => {
      item.classList.remove("active");
      if (item.getAttribute("data-tab") === tabId) {
        item.classList.add("active");
      }
    });

    // Forzar redibujo de gráficos si existen (Chart.js)
    setTimeout(() => {
      if (tabId === "escenario-f" && window.redrawFCharts) window.redrawFCharts();
      if (tabId === "escenario-g" && window.redrawGCharts) window.redrawGCharts();
      window.dispatchEvent(new Event("resize"));
    }, 100);

    // Cerrar sidebar en móvil después de navegar
    if (window.innerWidth <= 768) {
      closeSidebar();
    }
  }

  // ---------- Sidebar móvil ----------
  function toggleSidebar() {
    sidebar.classList.toggle("open");
    overlay.classList.toggle("visible");
    document.body.style.overflow = sidebar.classList.contains("open") ? "hidden" : "";
  }

  function closeSidebar() {
    sidebar.classList.remove("open");
    overlay.classList.remove("visible");
    document.body.style.overflow = "";
  }

  // ---------- Event Listeners ----------
  // Navegación por data-tab (sidebar, botones hero, cards)
  dataTabButtons.forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const tabId = btn.getAttribute("data-tab");
      if (tabId) switchTab(tabId);
    });
  });

  // Si existe hamburguesa y overlay
  if (hamburger) hamburger.addEventListener("click", toggleSidebar);
  if (overlay) overlay.addEventListener("click", closeSidebar);

  // Cerrar sidebar al redimensionar a escritorio
  window.addEventListener("resize", () => {
    if (window.innerWidth > 768 && sidebar.classList.contains("open")) {
      closeSidebar();
    }
  });

  // Tecla ESC para cerrar sidebar
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sidebar.classList.contains("open")) {
      closeSidebar();
    }
  });

  // Mostrar pestaña inicial (Inicio)
  switchTab("inicio");

  // Pequeño helper para que los gráficos se redibujen desde los scripts específicos
  // Los scripts F y G deben definir window.redrawFCharts y window.redrawGCharts
});