const fetch = (...args) => import('node-fetch').then(({ default: f }) => f(...args));
const { formatDateDdMmYyyy } = require('./format');

async function fetchIosFromAppStore(appId, country = 'us') {
  const cc = String(country || 'us').toLowerCase();
  const url = `https://itunes.apple.com/${cc}/lookup?id=${encodeURIComponent(appId)}`;
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const data = await response.json();
  let app = data.results && data.results[0];
  if (!app && cc !== 'us') {
    const fallback = await fetch(
      `https://itunes.apple.com/lookup?id=${encodeURIComponent(appId)}`,
      { headers: { Accept: 'application/json' } }
    );
    const fallbackData = await fallback.json();
    app = fallbackData.results && fallbackData.results[0];
  }
  if (!app) {
    throw new Error('app not found');
  }
  const releaseDate =
    app.currentVersionReleaseDate || app.releaseDate || null;
  return {
    ok: true,
    source: 'app-store',
    appId: String(appId),
    bundleId: app.bundleId || null,
    version: app.version,
    releaseDate,
    releaseDateDisplay: formatDateDdMmYyyy(releaseDate),
  };
}

module.exports = { fetchIosFromAppStore };