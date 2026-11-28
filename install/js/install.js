/**
 * /install/ - shows the part of the page that fits this phone.
 *
 *   Opened from the home screen already  -> straight into the app
 *   iPhone / iPad in Safari or Chrome    -> the four steps
 *   iPhone / iPad inside another app     -> "open in Safari first" + the steps
 *   Android                              -> the Google Play app
 *   Computer                             -> open this link on the iPhone
 */
(function () {
  'use strict';

  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
    || window.navigator.standalone === true;
  if (standalone) {
    location.replace('/');
    return;
  }

  var ua = navigator.userAgent || '';
  // iPadOS 13+ says "Macintosh": a Mac with a touch screen is an iPad
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var android = /Android/i.test(ua);

  var show = function (id, on) {
    var el = document.getElementById(id);
    if (el) el.hidden = !on;
  };

  if (ios) {
    // Browsers built into other apps cannot add to the home screen. Safari,
    // Chrome, Edge and Firefox can (iOS 16.4+); the in-app ones leave out
    // "Safari" or name themselves.
    var inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|LinkedInApp|GSA\//.test(ua)
      || !/Safari\//.test(ua);
    show('instInApp', inApp);
    show('instIos', true);

    // Notifications need iOS 16.4 or newer
    var m = ua.match(/OS (\d+)_(\d+)/);
    if (m) {
      var major = parseInt(m[1], 10);
      var minor = parseInt(m[2], 10);
      show('instOldIos', major < 16 || (major === 16 && minor < 4));
    }
  } else if (android) {
    show('instIos', false);
    show('instAndroid', true);
  } else {
    show('instIos', false);
    show('instDesktop', true);
  }

  // "Copy link"
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (btn) {
    var label = btn.textContent;
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy') || location.href;
      var done = function () {
        btn.textContent = btn.getAttribute('data-copied') || label;
        setTimeout(function () { btn.textContent = label; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text) && done(); });
      } else if (fallbackCopy(text)) {
        done();
      }
    });
  });

  /** Older browsers: copy through a hidden text field */
  function fallbackCopy(text) {
    var field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    field.setSelectionRange(0, text.length);
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    field.remove();
    return ok;
  }
})();
