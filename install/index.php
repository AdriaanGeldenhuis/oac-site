<?php
// =====================================================================
// /install/index.php — Install OAC on an iPhone (public, no login)
//
// The link to send people: https://oacapp.co.za/install/
// iPhone: how to add the site to the home screen (it then opens full
// screen, works offline and gets notifications - includes/pwa.php).
// Android: the Google Play app. Computer: open the link on the iPhone.
// install.js shows the part that fits the phone; without JS the iPhone
// steps show. Session-free like /policy/.
// =====================================================================
declare(strict_types=1);

require_once __DIR__ . '/../security/headers.php';
require_once __DIR__ . '/../includes/languages.php';
require_once __DIR__ . '/../includes/offline.php';
require_once __DIR__ . '/../includes/pwa.php';

const INST_LANGS = ['af', 'en', 'pt']; // the languages this page is written in
const INST_PLAY_URL = 'https://play.google.com/store/apps/details?id=za.co.oacapp.oacapp';

// ?lang=, else the phone's own language when this page has it, else English
$instLang = 'en';
if (isset($_GET['lang']) && is_string($_GET['lang']) && in_array($_GET['lang'], INST_LANGS, true)) {
    $instLang = $_GET['lang'];
} else {
    foreach (explode(',', (string)($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '')) as $part) {
        $code = strtolower(substr(trim($part), 0, 2));
        if (in_array($code, INST_LANGS, true)) {
            $instLang = $code;
            break;
        }
    }
}

function inst_t(string $key): string {
    global $instLang;
    return htmlspecialchars(__t($key, $instLang), ENT_QUOTES, 'UTF-8');
}

$siteUrl = 'https://oacapp.co.za/install/';
?>
<!doctype html>
<html lang="<?= $instLang ?>">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <?php pwa_head(); ?>
  <title><?= inst_t('inst_page_title') ?> — Old Apostolic Church</title>
  <meta name="description" content="<?= inst_t('inst_intro') ?>">
  <link rel="stylesheet" href="<?= htmlspecialchars(oac_asset('/install/css/install.css'), ENT_QUOTES, 'UTF-8') ?>">
</head>
<body>
<main class="inst">

  <nav class="inst-langs" aria-label="Language">
    <?php foreach (INST_LANGS as $code): ?>
      <a href="?lang=<?= $code ?>"<?= $code === $instLang ? ' aria-current="true"' : '' ?>><?= htmlspecialchars(LANG_NAMES[$code], ENT_QUOTES, 'UTF-8') ?></a>
    <?php endforeach; ?>
  </nav>

  <header class="inst-head">
    <img class="inst-icon" src="/assets/pwa/icon-192.png" width="96" height="96" alt="">
    <h1><?= inst_t('inst_heading') ?></h1>
    <p class="inst-intro"><?= inst_t('inst_intro') ?></p>
  </header>

  <!-- iPhone / iPad in another app's browser (Facebook, Instagram, ...) -->
  <section class="inst-card inst-card--alert" id="instInApp" hidden>
    <h2><?= inst_t('inst_inapp_title') ?></h2>
    <p><?= inst_t('inst_inapp_text') ?></p>
    <button type="button" class="inst-btn" data-copy="<?= htmlspecialchars($siteUrl, ENT_QUOTES, 'UTF-8') ?>" data-copied="<?= inst_t('inst_copied') ?>"><?= inst_t('inst_copy') ?></button>
  </section>

  <!-- iPhone / iPad: the steps (also shown without JS) -->
  <section class="inst-card" id="instIos">
    <p class="inst-warn" id="instOldIos" hidden><?= inst_t('inst_old_ios') ?></p>
    <ol class="inst-steps">
      <li>
        <span class="inst-num" aria-hidden="true">1</span>
        <div>
          <h2><?= inst_t('inst_step1_title') ?>
            <svg class="inst-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l-4 4h3v8h2V7h3l-4-4z"/><path d="M6 10h2v9h8v-9h2v11H6V10z"/></svg>
          </h2>
          <p><?= inst_t('inst_step1_text') ?></p>
        </div>
      </li>
      <li>
        <span class="inst-num" aria-hidden="true">2</span>
        <div>
          <h2><?= inst_t('inst_step2_title') ?>
            <svg class="inst-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zm0 2v14h14V5H5zm6 3h2v3h3v2h-3v3h-2v-3H8v-2h3V8z"/></svg>
          </h2>
          <p><?= inst_t('inst_step2_text') ?></p>
        </div>
      </li>
      <li>
        <span class="inst-num" aria-hidden="true">3</span>
        <div>
          <h2><?= inst_t('inst_step3_title') ?></h2>
          <p><?= inst_t('inst_step3_text') ?></p>
        </div>
      </li>
      <li>
        <span class="inst-num" aria-hidden="true">4</span>
        <div>
          <h2><?= inst_t('inst_step4_title') ?></h2>
          <p><?= inst_t('inst_step4_text') ?></p>
        </div>
      </li>
    </ol>
    <p class="inst-note"><?= inst_t('inst_no_share') ?></p>
  </section>

  <!-- Android: the Play Store app -->
  <section class="inst-card" id="instAndroid" hidden>
    <h2><?= inst_t('inst_android_title') ?></h2>
    <p><?= inst_t('inst_android_text') ?></p>
    <a class="inst-btn" href="<?= htmlspecialchars(INST_PLAY_URL, ENT_QUOTES, 'UTF-8') ?>" rel="noopener"><?= inst_t('inst_android_btn') ?></a>
  </section>

  <!-- Computer: open the link on the iPhone -->
  <section class="inst-card" id="instDesktop" hidden>
    <h2><?= inst_t('inst_desktop_title') ?></h2>
    <p><?= inst_t('inst_desktop_text') ?></p>
    <p class="inst-url"><?= htmlspecialchars($siteUrl, ENT_QUOTES, 'UTF-8') ?></p>
    <button type="button" class="inst-btn" data-copy="<?= htmlspecialchars($siteUrl, ENT_QUOTES, 'UTF-8') ?>" data-copied="<?= inst_t('inst_copied') ?>"><?= inst_t('inst_copy') ?></button>
  </section>

  <p class="inst-foot"><?= inst_t('inst_have_app') ?> <a href="/login.php"><?= inst_t('inst_sign_in') ?></a></p>

</main>
<script src="<?= htmlspecialchars(oac_asset('/install/js/install.js'), ENT_QUOTES, 'UTF-8') ?>"></script>
</body>
</html>
