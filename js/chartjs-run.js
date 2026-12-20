/* chartjs-run.js (依存: defer_390.js, main.js の debounce) */

/* ---------- 依存スクリプトの読み込み ---------- */

const CHARTJS_LOAD_TIMEOUT = 15000;

// Defer.js の onload コールバックで解決する Promise ラッパー
function loadChartScript(url, id, delay = 0) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout: ${url}`)), CHARTJS_LOAD_TIMEOUT);
    Defer.js(url, id, delay, () => {
      clearTimeout(timer);
      resolve();
    }, true);
  });
}

async function loadChartDependencies() {
  // 本体を先に読み込む (プラグインは Chart に依存するため)
  await loadChartScript('https://ai-image-journey.pages.dev/js/chartjs_463.min.js', 'chartjs_463');

  // プラグイン類は並列で読み込む
  await Promise.all([
    loadChartScript('https://ai-image-journey.pages.dev/js/chartjs-plugin-datalabels.min.js', 'chartjsdatalabelsplugin'),
    loadChartScript('https://ai-image-journey.pages.dev/js/chartjs-adapter-date-fns.bundle.min.js', 'chartjsadapterdatefns'),
    loadChartScript('https://ai-image-journey.pages.dev/js/chartjs_arrow_plugin.js', 'chartjsarrowplugin'),
    loadChartScript('https://ai-image-journey.pages.dev/js/papaprase.js', 'papapease'),
  ]);
}

/* ---------- 状態 ---------- */

let chartsInitialized = false;
let rafId = null;
let resizeScheduled = false;

document.querySelectorAll('.chartjs-container').forEach(figure => {
  figure.classList.add('box-img');
});

function getCurrentThemeColor() {
  return getComputedStyle(document.documentElement).getPropertyValue('--bs-body-color').trim();
}

function getCurrentGridColor() {
  return getComputedStyle(document.documentElement).getPropertyValue('--bs-gray-600').trim();
}

function calculateDynamicPadding(specificContainer = null) {
  const container = specificContainer || document.querySelector('.chartjs-container');

  if (!container) {
    return 24;
  }

  const containerWidth = container.offsetWidth;
  const containerHeight = container.offsetHeight;
  const aspectRatio = containerWidth / containerHeight;

  let coefficient;
  if (aspectRatio >= 1) {
    coefficient = 0.05;
  } else {
    coefficient = 0.1;
  }

  const calculatedPadding = Math.round(containerWidth * coefficient);
  return calculatedPadding;
}

function findContainerForChart(canvas) {
  let parent = canvas.parentElement;
  while (parent && parent !== document.body) {
    if (parent.classList.contains('chartjs-container')) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

function wrapChartjsCanvas() {
  const canvases = document.querySelectorAll('canvas.chartjs');

  canvases.forEach(canvas => {
    if (canvas.parentElement && canvas.parentElement.classList.contains('chartjs-wrapper')) {
      return;
    }

    const wrapper = document.createElement('div');
    wrapper.classList.add('chartjs-wrapper');

    canvas.parentNode.insertBefore(wrapper, canvas);
    wrapper.appendChild(canvas);
  });
}

function updateChartPadding() {
  Object.values(Chart.instances).forEach(chart => {
    const container = findContainerForChart(chart.canvas);
    if (!container) return;

    const newPadding = calculateDynamicPadding(container);

    if (!chart.options.layout) {
      chart.options.layout = {};
    }
    chart.options.layout.padding = newPadding;
    chart.update('none');
  });
}

// main.js のダークモード切替ボタンからもグローバル関数として呼ばれる
function updateAllChartColors() {
  if (typeof Chart === 'undefined') return;

  const currentColor = getCurrentThemeColor();
  const gridColor = getCurrentGridColor();
  Chart.defaults.color = currentColor;

  Object.values(Chart.instances).forEach(chart => {
    if (chart.options.scales) {
      Object.keys(chart.options.scales).forEach(scaleKey => {
        const scale = chart.options.scales[scaleKey];
        if (scale.ticks) scale.ticks.color = currentColor;
        if (scale.title) scale.title.color = currentColor;
        if (scale.grid) scale.grid.color = gridColor;
        if (scale.border) scale.border.color = gridColor;
      });
    }

    const plugins = chart.options.plugins;
    if (plugins) {
      if (plugins.legend?.labels) plugins.legend.labels.color = currentColor;
      if (plugins.title) plugins.title.color = currentColor;
      if (plugins.datalabels) plugins.datalabels.color = currentColor;
    }

    chart.update('none');
  });
}

function createAllCharts() {
  const canvases = document.querySelectorAll('.chartjs');

  canvases.forEach((canvas, index) => {
    const funcName = `createChart${index + 1}`;
    if (typeof window[funcName] === 'function') {
      window[funcName]();
    }
  });
}

function applyIndividualPadding() {
  Object.values(Chart.instances).forEach(chart => {
    const container = findContainerForChart(chart.canvas);
    if (!container) return;

    const padding = calculateDynamicPadding(container);

    if (!chart.options.layout) {
      chart.options.layout = {};
    }
    chart.options.layout.padding = padding;
    chart.update('none');
  });
}

function initializeCharts() {
  wrapChartjsCanvas();

  if (!chartsInitialized) {
    Chart.register(ChartDataLabels);
    Chart.defaults.layout.padding = 24;
    chartsInitialized = true;
  }

  createAllCharts();
  applyIndividualPadding();
  updateAllChartColors();

  // requestAnimationFrameでCanvas要素のサイズ設定を最適化
  requestAnimationFrame(() => {
    document.querySelectorAll('.chartjs').forEach(canvas => {
      canvas.style.width = 'auto';
      canvas.style.height = 'auto';
    });
  });
}

// リサイズ処理をrequestAnimationFrameで最適化
function handleResize() {
  if (resizeScheduled) return;

  resizeScheduled = true;

  if (rafId !== null) {
    cancelAnimationFrame(rafId);
  }

  rafId = requestAnimationFrame(() => {
    updateChartPadding();
    updateAllChartColors();

    Object.values(Chart.instances).forEach(chart => chart.resize());

    document.querySelectorAll('.chartjs').forEach(canvas => {
      canvas.style.width = 'auto';
      canvas.style.height = 'auto';
    });

    resizeScheduled = false;
    rafId = null;
  });
}

/* ---------- 実行 ---------- */

// 全ての依存スクリプトの読み込み完了後に初期化する
loadChartDependencies()
  .then(() => {
    window.addEventListener('resize', debounce(handleResize, 100));
    initializeCharts();
  })
  .catch(err => console.warn('[chartjs-run]', err));