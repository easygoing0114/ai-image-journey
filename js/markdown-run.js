/* markdown-run.js (依存: defer_390.js) */

(function () {
  'use strict';

  const LOAD_TIMEOUT = 15000;

  // Defer.js の onload コールバックで解決する Promise ラッパー
  function loadScript(url, id, delay = 0) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timeout: ${url}`)), LOAD_TIMEOUT);
      Defer.js(url, id, delay, () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }

  // 以前の main.js と同様に並列で読み込む
  Promise.all([
    loadScript('https://ai-image-journey.pages.dev/js/turndown.min.js', 'turndown'),
    loadScript('https://ai-image-journey.pages.dev/js/turndown-plugin-gfm.js', 'turndownplugin'),
    loadScript('https://ai-image-journey.pages.dev/js/marked.min.js', 'marked'),
    loadScript('https://ai-image-journey.pages.dev/js/marked_index.umd.js', 'markedplugin'),
  ]).catch((err) => console.warn('[markdown-run]', err));
})();