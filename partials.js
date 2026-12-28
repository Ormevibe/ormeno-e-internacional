(() => {
  "use strict";

  const partials = [
    "sections/hero.html",
    "sections/companies.html",
    "sections/telemetry.html",
    "sections/gallery.html",
    "sections/fleet.html",
    "sections/ranking.html",
    "sections/team.html",
    "sections/community.html",
    "sections/application.html",
    "sections/footer.html",
    "sections/dialogs.html"
  ];
  const container = document.getElementById("page-sections");

  async function loadPage() {
    const markup = await Promise.all(partials.map(async (path) => {
      const response = await fetch(path, { cache: "no-cache" });
      if (!response.ok) throw new Error(`No se pudo cargar ${path} (HTTP ${response.status}).`);
      return response.text();
    }));
    container.innerHTML = markup.join("\n");
    container.setAttribute("aria-busy", "false");

    const app = document.createElement("script");
    app.src = "script.js?v=20261227-gallery-01";
    document.body.append(app);
  }

  loadPage().catch((error) => {
    console.error("Falló la carga de las secciones del sitio.", error);
    container.innerHTML = '<p class="page-load-error" role="alert">No se pudieron cargar los apartados. Abre el sitio desde un servidor web y vuelve a intentarlo.</p>';
    container.setAttribute("aria-busy", "false");
  });
})();
