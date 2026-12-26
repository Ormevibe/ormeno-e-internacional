(() => {
  "use strict";

  const themeButton = document.querySelector(".theme-toggle");
  const themeLabel = themeButton.querySelector(".theme-label");
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const dark = theme === "dark";
    themeButton.setAttribute("aria-label", dark ? "Cambiar a tema claro" : "Cambiar a tema oscuro");
    themeLabel.textContent = dark ? "Oscuro" : "Claro";
    themeMeta.content = dark ? "#171b19" : "#f3f1eb";
  }

  applyTheme("light");
  themeButton.addEventListener("click", () => {
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });
  document.getElementById("current-year").textContent = new Date().getFullYear();
})();
