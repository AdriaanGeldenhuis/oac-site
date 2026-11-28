/**
 * Offline in the app (loaded by header_footer/header.php on every page).
 *
 * Inside the Android app (window.NativeApp, see assets/js/fcm-bridge.js) and
 * the iPhone app (the site opened from the home screen, see /install/) it
 * registers the service worker (/sw.js) and asks it to keep Welcome, the
 * Bible and Sing Emmanuel up to date on the phone, so they open without
 * internet. In the iPhone app the same worker shows the push notifications
 * (assets/js/pwa-push.js). In a normal browser tab nothing is registered.
 *
 * On every page it shows the small "You are offline" pill (#oacOfflinePill)
 * while the phone has no connection.
 */
(function () {
  'use strict';

  var homeScreenApp = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
    || window.navigator.standalone === true;
  var inApp = typeof window.NativeApp !== 'undefined' || homeScreenApp;

  if (inApp && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' })
      .then(function () { return navigator.serviceWorker.ready; })
      .then(function (reg) {
        if (reg.active && navigator.onLine !== false) {
          reg.active.postMessage({ type: 'oac-warm' });
        }
      })
      .catch(function () { /* no offline copy on this phone, the site still works */ });
  }

  function syncPill() {
    var pill = document.getElementById('oacOfflinePill');
    if (pill) pill.hidden = navigator.onLine !== false;
  }

  window.addEventListener('online', function () {
    syncPill();
    // Back online: bring the offline copy up to date
    if (inApp && navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'oac-warm' });
    }
  });
  window.addEventListener('offline', syncPill);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncPill);
  } else {
    syncPill();
  }
})();
