/* HANGMAN — installability and service worker registration. */
(function () {
  'use strict';

  var installEvent = null;
  var installButton = document.getElementById('menu-install');

  if (installButton) {
    installButton.addEventListener('click', function () {
      if (!installEvent) return;
      installEvent.prompt();
      installEvent.userChoice.then(function () {
        installEvent = null;
        installButton.hidden = true;
      }).catch(function () { /* user dismissed */ });
    });
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    installEvent = event;
    if (installButton) installButton.hidden = false;
  });

  window.addEventListener('appinstalled', function () {
    installEvent = null;
    if (installButton) installButton.hidden = true;
  });

  // Service workers require a secure context and an HTTP(S) origin.
  if (!('serviceWorker' in navigator) || !window.isSecureContext || !/^https?:$/.test(location.protocol)) return;

  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () {
      // Offline support is optional; the game still runs normally.
    });
  });
})();
