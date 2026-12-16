/* Mezzanotte Express · installazione come app */
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  var box = document.getElementById('install');
  if (!box) return;
  var btn = document.getElementById('install-btn');
  var hint = document.getElementById('install-hint');
  var deferred = null;

  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  if (standalone) return;

  var ua = navigator.userAgent || '';
  var ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /android/i.test(ua);

  function show(withButton, text) {
    box.hidden = false;
    btn.hidden = !withButton;
    hint.textContent = text;
  }

  if (ios) {
    show(false, 'Su iPhone: apri il link in Safari, tocca Condividi e poi «Aggiungi alla schermata Home».');
  } else if (android) {
    show(false, 'Su Android: apri il link in Chrome, poi menu ⋮ → «Installa app» o «Aggiungi a schermata Home».');
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    show(true, 'Si installa come un\'app: icona sulla schermata Home e funziona anche senza rete.');
  });

  btn.addEventListener('click', function () {
    if (!deferred) return;
    deferred.prompt();
    deferred.userChoice.finally(function () { deferred = null; });
  });

  window.addEventListener('appinstalled', function () { box.hidden = true; });
})();
