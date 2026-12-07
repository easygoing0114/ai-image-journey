/**
 * .download-link-container 内のリンクを、クリックで直接ダウンロードされる
 * リンクに自動変換するスクリプト。
 *
 * 使い方: </body> の直前などで読み込むだけ。
 *   <script src="download-link.js" defer></script>
 */
(function () {
  'use strict';

  var SELECTOR = '.download-link-container a.download-link';

  // URL またはリンクテキストからファイル名を決める
  function getFilename(a) {
    try {
      var path = new URL(a.href, location.href).pathname;
      var name = decodeURIComponent(path.split('/').pop() || '');
      if (name) return name;
    } catch (e) {}
    return a.textContent.trim() || 'download';
  }

  // fetch → Blob → 一時リンクで強制ダウンロード
  // (別オリジンでも download 属性が効かない問題を回避する)
  async function forceDownload(url, filename) {
    var res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    var blob = await res.blob();
    var objUrl = URL.createObjectURL(blob);

    var tmp = document.createElement('a');
    tmp.href = objUrl;
    tmp.download = filename;
    document.body.appendChild(tmp);
    tmp.click();
    tmp.remove();

    setTimeout(function () { URL.revokeObjectURL(objUrl); }, 10000);
  }

  function convert(a) {
    if (a.dataset.dlConverted) return; // 二重処理を防ぐ
    a.dataset.dlConverted = '1';

    var filename = getFilename(a);
    // リンク文字列の先頭に "⬇ Download " を追加(重複して付けない)
    // ※ ファイル名の取得より後に実行する
    var label = a.textContent.trim();
    if (label.indexOf('⬇ Download ') !== 0) {
      a.textContent = '⬇ Download ' + label;
    }

    a.setAttribute('download', filename); // 同一オリジンならこれだけで有効
    a.setAttribute('rel', 'noopener');

    a.addEventListener('click', function (e) {
      e.preventDefault();
      forceDownload(a.href, filename).catch(function () {
        // CORS 等で失敗した場合は通常のリンク遷移にフォールバック
        window.open(a.href, '_blank', 'noopener');
      });
    });
  }

  function run(root) {
    (root || document).querySelectorAll(SELECTOR).forEach(convert);
  }

  // 初期表示分
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { run(); });
  } else {
    run();
  }

  // 後から追加されたリンク(動的に挿入されるコンテンツ)にも対応
  new MutationObserver(function (mutations) {
    mutations.forEach(function (m) {
      m.addedNodes.forEach(function (node) {
        if (node.nodeType !== 1) return;
        if (node.matches && node.matches(SELECTOR)) convert(node);
        else run(node);
      });
    });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();