<?php
/**
 * The iPhone app (PWA) - shared helpers
 * ======================================
 * iPhones install OAC from Safari ("Add to Home Screen", see /install/).
 * It then opens full screen like an app, works offline like the Android app
 * (/sw.js), and gets push notifications through the same Firebase project
 * the Android app uses: the phone's web token goes into fcm_tokens like an
 * Android token, so every push the site already sends reaches it too.
 *
 *   pwa_head()        the <head> tags (manifest, home-screen icon, title)
 *   pwa_push_attrs()  the data-* attributes header.php gives pwa-push.js
 *
 * FIREBASE WEB SETTINGS (public values, safe to commit - every browser sees
 * them). Until all of them are filled in, the iPhone app works but does not
 * offer notifications. Firebase console, project oac-app-5728d:
 *   1. Project settings > General > Your apps > Add app > Web (</>).
 *      Name it "OAC iPhone". Copy apiKey and appId from the config shown.
 *   2. Project settings > Cloud Messaging > Web configuration >
 *      Web Push certificates > Generate key pair. Copy the key (the long
 *      text starting with "B") into PWA_VAPID_KEY.
 * projectId and messagingSenderId are already the Android app's own
 * (App Files/app/google-services.json).
 */
declare(strict_types=1);

const PWA_FIREBASE_API_KEY = '';                  // step 1: apiKey
const PWA_FIREBASE_APP_ID = '';                   // step 1: appId ("1:545029913226:web:...")
const PWA_FIREBASE_PROJECT_ID = 'oac-app-5728d';
const PWA_FIREBASE_SENDER_ID = '545029913226';
const PWA_VAPID_KEY = '';                         // step 2: the Web Push key pair

/** The home-screen tags. Every page calls this in its <head>. */
function pwa_head(): void {
    static $done = false;
    if ($done) return;
    $done = true;
    ?>
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#0a0a0a">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="apple-mobile-web-app-title" content="OAC">
<link rel="apple-touch-icon" href="/assets/pwa/apple-touch-icon.png">
<?php
}

/** The Firebase web settings for pwa-push.js, or null while any is missing */
function pwa_push_config(): ?array {
    $config = [
        'apiKey' => PWA_FIREBASE_API_KEY,
        'appId' => PWA_FIREBASE_APP_ID,
        'projectId' => PWA_FIREBASE_PROJECT_ID,
        'messagingSenderId' => PWA_FIREBASE_SENDER_ID,
        'vapidKey' => PWA_VAPID_KEY,
    ];
    foreach ($config as $value) {
        if (trim($value) === '') return null;
    }
    return $config;
}

/**
 * The attributes on header.php's pwa-push.js tag:
 *   data-config  the Firebase web settings (absent: no notifications offered)
 *   data-member  "1" when someone is signed in (tokens belong to a member)
 *   data-linked  "1" when this session already registered this phone's token
 *                (register_token.php keeps it in $_SESSION['fcm_token'];
 *                logout.php unlinks it, so a new login registers again)
 */
function pwa_push_attrs(): string {
    $e = static fn(string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $out = '';
    $config = pwa_push_config();
    if ($config !== null) {
        $out .= ' data-config="' . $e((string)json_encode($config, JSON_UNESCAPED_SLASHES)) . '"';
    }
    if (!empty($_SESSION['user_id'])) {
        $out .= ' data-member="1"';
    }
    if (!empty($_SESSION['fcm_token'])) {
        $out .= ' data-linked="1"';
    }
    return $out;
}
