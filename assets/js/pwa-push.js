/**
 * Push notifications in the iPhone app (the site added to the home screen).
 * Loaded by header_footer/header.php on every page; the settings come from
 * includes/pwa.php as data-* attributes on this script tag.
 *
 * The Android app does its own push (assets/js/fcm-bridge.js). Here, only in
 * the home-screen app (iPhone: iOS 16.4 or newer), for a signed-in member:
 *
 *   - Not asked yet: a card offers "Turn on". iOS only asks when the member
 *     taps something, so the question is asked from that tap.
 *   - Allowed: Firebase gives this phone a web token, which goes to
 *     /admin/api/fcm/register_token.php like an Android token. From then on
 *     every push the site sends reaches the iPhone too; /sw.js shows it.
 *     Registered once per login (data-linked), and checked once a day in
 *     case Firebase changed the token.
 *   - Blocked: nothing (the member can allow it in iPhone Settings).
 *
 * The Firebase SDK (assets/vendor/firebase) is only downloaded when needed.
 */
(function () {
  'use strict';

  var tag = document.currentScript;
  var attr = function (name) { return tag ? tag.getAttribute(name) : null; };

  // A tapped notification whose page could not be opened by the service
  // worker itself (sw.js, notificationclick): it asks the open page to go there
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (event) {
      var data = event.data || {};
      if (data.type !== 'oac-open' || typeof data.url !== 'string') return;
      try {
        var url = new URL(data.url, location.origin);
        if (url.origin === location.origin) location.href = url.href;
      } catch (e) { /* not a link of ours */ }
    });
  }

  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
    || window.navigator.standalone === true;
  var inAndroidApp = typeof window.NativeApp !== 'undefined';

  if (inAndroidApp || !standalone || attr('data-member') !== '1') return;
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;

  var config = parse(attr('data-config'));
  if (!config) return;
  var strings = parse(attr('data-strings')) || {};
  var sdk = (attr('data-sdk') || '').split(' ').filter(Boolean);
  if (sdk.length !== 2) return;

  var linked = attr('data-linked') === '1';
  var DAY = 24 * 60 * 60 * 1000;
  var KEY_TOKEN = 'oac_push_token';     // the token last registered from here
  var KEY_CHECKED = 'oac_push_checked'; // when it was last checked
  var KEY_LATER = 'oac_push_later';     // "Not now": until when the card stays away
  var SNOOZE = 7 * DAY;

  var permission = Notification.permission;
  if (permission === 'granted') {
    var checked = Number(store(KEY_CHECKED)) || 0;
    if (!linked || Date.now() - checked > DAY) {
      onReady(function () { sync(); });
    }
  } else if (permission === 'default') {
    if ((Number(store(KEY_LATER)) || 0) < Date.now()) {
      onReady(showCard);
    }
  }

  // ===== TOKEN =====

  var sdkLoading = null;

  function loadSdk() {
    if (!sdkLoading) {
      sdkLoading = loadScript(sdk[0]).then(function () { return loadScript(sdk[1]); });
      sdkLoading.catch(function () { sdkLoading = null; }); // try again next time
    }
    return sdkLoading;
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function getToken() {
    return loadSdk()
      .then(function () { return window.firebase.messaging.isSupported(); })
      .then(function (ok) {
        if (!ok) return null;
        var fb = window.firebase;
        var app = fb.apps.length ? fb.app() : fb.initializeApp({
          apiKey: config.apiKey,
          appId: config.appId,
          projectId: config.projectId,
          messagingSenderId: config.messagingSenderId
        });
        // offline.js registers /sw.js in the home-screen app; this is the
        // same registration, and the token's pushes arrive there
        return navigator.serviceWorker.register('/sw.js', { scope: '/' })
          .then(function () { return navigator.serviceWorker.ready; })
          .then(function (reg) {
            return fb.messaging(app).getToken({ vapidKey: config.vapidKey, serviceWorkerRegistration: reg });
          });
      });
  }

  /** Get this phone's token and give it to the server (when it is new to it). Resolves true when linked. */
  function sync() {
    if (navigator.onLine === false) return Promise.resolve(false);
    return getToken()
      .then(function (token) {
        if (!token) return false;
        if (linked && token === store(KEY_TOKEN)) {
          store(KEY_CHECKED, String(Date.now()));
          return true;
        }
        return fetch('/admin/api/fcm/register_token.php', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: token, device_info: 'Home screen app | ' + navigator.userAgent })
        })
          .then(function (res) { return res.json(); })
          .then(function (data) {
            if (!data || data.success !== true) return false;
            linked = true;
            store(KEY_TOKEN, token);
            store(KEY_CHECKED, String(Date.now()));
            return true;
          });
      })
      .catch(function () { return false; }); // the next page tries again
  }

  // ===== THE CARD =====

  function showCard() {
    var card = document.createElement('div');
    card.className = 'oac-push';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-labelledby', 'oacPushTitle');
    card.setAttribute('aria-describedby', 'oacPushText');
    card.innerHTML =
      '<div class="oac-push-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg></div>' +
      '<div><p class="oac-push-title" id="oacPushTitle"></p><p class="oac-push-text" id="oacPushText"></p></div>' +
      '<div class="oac-push-actions">' +
      '<button type="button" class="oac-push-btn" data-later></button>' +
      '<button type="button" class="oac-push-btn oac-push-btn--on" data-on></button>' +
      '</div>';

    var title = card.querySelector('.oac-push-title');
    var text = card.querySelector('.oac-push-text');
    var actions = card.querySelector('.oac-push-actions');
    var later = card.querySelector('[data-later]');
    var on = card.querySelector('[data-on]');

    title.textContent = strings.title || 'Turn on notifications';
    text.textContent = strings.text || 'Get prayer requests, the daily thought and reminders on this phone.';
    later.textContent = strings.later || 'Not now';
    on.textContent = strings.on || 'Turn on';

    document.body.appendChild(card);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { card.classList.add('is-on'); });
    });

    // Ready for the tap, so the token comes quickly once it is allowed
    loadSdk().catch(function () {});

    later.addEventListener('click', function () {
      store(KEY_LATER, String(Date.now() + SNOOZE));
      hide();
    });

    on.addEventListener('click', function () {
      on.disabled = true;
      later.disabled = true;
      // Asked straight from the tap: iOS ignores the question otherwise
      var asked;
      try {
        asked = Notification.requestPermission();
      } catch (e) {
        asked = null;
      }
      Promise.resolve(asked).then(function (result) {
        result = result || Notification.permission;
        if (result === 'granted') {
          return sync().then(function (ok) {
            if (ok) {
              say(strings.done || 'Notifications are on.');
            } else {
              say(strings.failed || 'Could not turn on notifications now. Open the app again later.');
            }
          });
        }
        if (result === 'denied') {
          say(strings.blocked || 'Notifications are off. Turn them on in Settings > Notifications > OAC.');
          return;
        }
        // Closed without an answer: ask again another day
        store(KEY_LATER, String(Date.now() + DAY));
        hide();
      });
    });

    function say(message) {
      title.textContent = message;
      text.textContent = '';
      text.hidden = true;
      actions.hidden = true;
      setTimeout(hide, 5000);
    }

    function hide() {
      card.classList.remove('is-on');
      setTimeout(function () { card.remove(); }, 400);
    }
  }

  // ===== HELPERS =====

  function parse(raw) {
    if (!raw) return null;
    try {
      var value = JSON.parse(raw);
      return value && typeof value === 'object' ? value : null;
    } catch (e) {
      return null;
    }
  }

  /** localStorage, which a private or full phone may refuse */
  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) { /* not kept: asked again next time */ }
    return null;
  }

  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }
})();
