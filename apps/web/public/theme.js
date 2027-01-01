// Runs before the page is drawn, so that a dark screen never starts out white.
// "system" (the default) follows the device; "light" and "dark" stick.
(function () {
  var dark = window.matchMedia('(prefers-color-scheme: dark)');
  function apply() {
    var choice = localStorage.getItem('theme');
    var theme = choice === 'light' || choice === 'dark' ? choice : dark.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
  }
  apply();
  dark.addEventListener('change', apply);
  window.addEventListener('themechange', apply);
})();
