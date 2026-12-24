const fetch = (...args) => import('node-fetch').then(({ default: f }) => f(...args));

const APKPURE_API =
  'https://api.pureapk.com/m/v3/cms/app_version?hl=en-US&package_name=';
const API_HEADERS = {
  'x-sv': '29',
  'x-abis': 'arm64-v8a,armeabi-v7a,armeabi,x86,x86_64',
  'x-gp': '1',
  'x-cv': '3172501',
};

const { formatDateDdMmYyyy } = require('./format');

function parseApkPureVersionPayload(buffer) {
  const text = buffer.toString('latin1');
  const verRe = /(\d+(?:\.\d+)+):\s*\(?([a-fA-F0-9]{32,})/g;
  const isoRe = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+00:00/g;
  const now = Date.now();
  const matches = [...text.matchAll(verRe)];
  const entries = [];
  const seenVer = new Set();

  for (let i = 0; i < matches.length; i++) {
    const version = matches[i][1];
    if (seenVer.has(version)) continue;
    seenVer.add(version);

    const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
    const chunk = text.slice(matches[i].index, end);
    const dates = [...chunk.matchAll(isoRe)].map((x) => x[0]);
    const plausible = dates.filter((d) => new Date(d).getTime() <= now + 86400000);
    entries.push({
      version,
      releaseDate: plausible[0] || dates[0] || null,
    });
  }

  if (entries.length) return entries[0];

  const vn = text.match(/[?&]vn=([\d.]+)/);
  if (vn) {
    const dates = [...text.matchAll(isoRe)].map((x) => x[0]);
    const plausible = dates.filter((d) => new Date(d).getTime() <= now + 86400000);
    return {
      version: vn[1],
      releaseDate: plausible[0] || dates[0] || null,
    };
  }

  return null;
}

async function fetchAndroidFromApkPure(packageName) {
  const url = APKPURE_API + encodeURIComponent(packageName);
  const response = await fetch(url, { headers: API_HEADERS });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  const latest = parseApkPureVersionPayload(buffer);
  if (!latest) {
    throw new Error('no version data in response');
  }
  return {
    ok: true,
    source: 'apkpure',
    packageName,
    version: latest.version,
    releaseDate: latest.releaseDate,
    releaseDateDisplay: formatDateDdMmYyyy(latest.releaseDate),
  };
}

module.exports = { fetchAndroidFromApkPure, parseApkPureVersionPayload };