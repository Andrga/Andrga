/*
 * EN / ES language switch.
 * Both languages live side by side in the HTML (data-lang="en|es");
 * <html lang> decides which one is shown. The choice is remembered and,
 * on a first visit, the browser language is used (inline script in <head>).
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var titleEl = document.querySelector("title");

  function setLang(lang) {
    root.lang = lang;
    if (titleEl && titleEl.dataset[lang]) document.title = titleEl.dataset[lang];
    try { localStorage.setItem("lang", lang); } catch (e) { /* storage unavailable */ }
  }

  setLang(root.lang === "es" ? "es" : "en");

  document.querySelectorAll(".lang-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setLang(root.lang === "es" ? "en" : "es");
    });
  });
})();
