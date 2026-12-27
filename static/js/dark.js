/* Dark mode toggle.
 *
 * The initial `dark` class on <html> is set by the inline script in
 * templates/base.html (stored choice, else the system preference) so there
 * is no flash of the wrong theme; this file only handles the toggle button
 * and later system-preference changes.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var KEY = "theme";
  var btn = document.querySelector(".js-dark-toggle");
  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function stored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function store(value) {
    try { localStorage.setItem(KEY, value); } catch (e) {}
  }
  function isDark() {
    return root.classList.contains("dark");
  }
  function apply(dark) {
    root.classList.toggle("dark", dark);
    if (!btn) return;
    var label = dark ? "Switch to light mode" : "Switch to dark mode";
    btn.setAttribute("aria-pressed", dark ? "true" : "false");
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
  }

  apply(isDark());

  if (btn) {
    btn.addEventListener("click", function () {
      var dark = !isDark();
      apply(dark);
      store(dark ? "dark" : "light");
    });
  }

  if (media && media.addEventListener) {
    media.addEventListener("change", function (e) {
      if (!stored()) apply(e.matches);
    });
  }
})();
