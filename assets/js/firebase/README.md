# Firebase JS SDK (self-hosted)

Used only by `/assets/js/pwa-push.js` to get the iPhone app's push token.
Served from here because the site's CSP (`security/headers.php`) allows
scripts from this site only.

- Version: 12.19.0, the compat builds
  `firebase-app-compat.js` and `firebase-messaging-compat.js`, copied
  unchanged from the npm package `firebase@12.19.0`.
- License: Apache-2.0 (https://github.com/firebase/firebase-js-sdk).

To update: `npm pack firebase@<version>`, copy the same two files from
`package/` over these and change the version above.
