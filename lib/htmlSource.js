const fetch = (...args) => import('node-fetch').then(({ default: f }) => f(...args));
const { formatDateDdMmYyyy } = require('./format');

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function displayFromYmd(ymd) {
  if (!ymd) return null;
  const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return `${m[3]}.${m[2]}.${m[1]}`;
}

function parseReleaseDate(html) {
  const og = html.match(
    /property="og:release_date"\s+content="([^"]+)"/i
  );
  if (og) {
    const iso = og[1].includes('T') ? og[1] : `${og[1]}T00:00:00Z`;
    return {
      releaseDate: iso,
      releaseDateDisplay: formatDateDdMmYyyy(iso) || displayFromYmd(og[1]),
    };
  }

  const cn = html.match(
    /更新时间[：:]\s*(\d{4}-\d{2}-\d{2})(?:\s+\d{2}:\d{2})?/i
  );
  if (cn) {
    const iso = `${cn[1]}T00:00:00Z`;
    return {
      releaseDate: iso,
      releaseDateDisplay: displayFromYmd(cn[1]),
    };
  }

  const cn2 = html.match(
    /<span>更新时间[：:]<\/span><b>(\d{4}-\d{2}-\d{2})/i
  );
  if (cn2) {
    const iso = `${cn2[1]}T00:00:00Z`;
    return { releaseDate: iso, releaseDateDisplay: displayFromYmd(cn2[1]) };
  }

  return { releaseDate: null, releaseDateDisplay: null };
}

function parseVersion(html) {
  const patterns = [
    /应用版本[：:]\s*v?([\d.]+)/i,
    /<span class="version">v?([\d.]+)/i,
    /softver\s*:\s*['"]v?([\d.]+)/i,
    /下载v([\d.]+)/i,
    /<h1[^>]*>[\s\S]{0,120}?<span>v?([\d.]+)/i,
    /<title>[^<]*v([\d.]+)/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) return m[1];
  }
  return null;
}

function parseByHost(hostname, html) {
  const host = hostname.replace(/^www\./, '').toLowerCase();
  const version = parseVersion(html);
  const dates = parseReleaseDate(html);

  if (!version) {
    throw new Error(`version not found on ${host}`);
  }

  return {
    ok: true,
    source: `html:${host}`,
    version,
    ...dates,
  };
}

async function fetchHtml(url) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    },
    redirect: 'follow',
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const ct = (response.headers.get('content-type') || '').toLowerCase();
  if (!ct.includes('text/html') && !ct.includes('application/xhtml')) {
    throw new Error(`not HTML (${ct || 'unknown'})`);
  }
  const buf = Buffer.from(await response.arrayBuffer());
  return decodeHtmlBuffer(buf, ct);
}

function decodeHtmlBuffer(buf, contentType) {
  const charsetMatch = contentType.match(/charset=([\w-]+)/i);
  const declared = charsetMatch ? charsetMatch[1].toLowerCase() : null;
  const attempts = [
    declared,
    'utf-8',
    'gbk',
    'gb2312',
  ].filter(Boolean);
  const seen = new Set();
  for (const enc of attempts) {
    if (seen.has(enc)) continue;
    seen.add(enc);
    try {
      if (enc === 'utf-8' || enc === 'utf8') {
        return buf.toString('utf8');
      }
      const td = new TextDecoder(enc);
      return td.decode(buf);
    } catch {
      /* next */
    }
  }
  return buf.toString('utf8');
}

async function fetchAndroidFromHtmlPage(pageUrl) {
  const u = new URL(pageUrl);
  const html = await fetchHtml(pageUrl);
  return parseByHost(u.hostname, html);
}

function isApkPureUrl(href) {
  return href && href.includes('apkpure.com');
}

function shouldFetchAndroidFromHtml(href) {
  if (!href || isApkPureUrl(href)) return false;
  if (href.startsWith('javascript:') || href.includes('dl-stub')) return false;
  return /^https?:\/\//i.test(href);
}

module.exports = {
  fetchAndroidFromHtmlPage,
  shouldFetchAndroidFromHtml,
  isApkPureUrl,
  parseByHost,
  parseVersion,
  parseReleaseDate,
};