const fs = require('fs/promises');
const path = require('path');
const { metaDisplay } = require('./format');

const TEMPLATE_PATH = path.join(__dirname, '..', 'src', 'page.template.html');
const DIST_DIR = path.join(__dirname, '..', 'docs');
const DIST_INDEX_PATH = path.join(DIST_DIR, 'index.html');

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
}

function buildSearchString(app) {
  const parts = [
    app.nameEn,
    app.nameZh,
    app.packageName,
    app.id,
    ...(app.searchTags || []),
  ];
  return parts.filter(Boolean).join(' ');
}

function metaCell(meta) {
  const m = metaDisplay(meta?.ok ? meta : null);
  return `<td class="meta meta-stack"><div class="meta-ver">${escapeHtml(m.version)}</div><div class="meta-date">${escapeHtml(m.date)}</div></td>`;
}

const DL_UNAVAIL_ICON = `<svg class="dl-unavail-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="M8 15A7 7 0 1 0 8 1a7 7 0 0 0 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16zM5.354 4.646a.5.5 0 1 0-.708.708l6 6a.5.5 0 0 0 .708-.708l-6-6z"/></svg>`;

function downloadCell(url, { ios = false } = {}) {
  if (!url) {
    return `<td class="download"><div class="dl-cell"><span class="dl-stub dl-btn dl-mobile">—</span><span class="dl-stub dl-qr dl-desktop" aria-label="Unavailable">${DL_UNAVAIL_ICON}</span></div></td>`;
  }
  const href = escapeHtml(url);
  const iosClass = ios ? ' dl-ios' : '';
  const label = ios ? 'App Store' : 'APK';
  return `<td class="download"><div class="dl-cell">
        <a class="dl-live${iosClass} dl-mobile" href="${href}" rel="noopener noreferrer" target="_blank">${label}</a>
        <button type="button" class="dl-qr-btn dl-btn dl-desktop" data-qr-url="${href}">QR</button>
      </div></td>`;
}

function renderAppRow(app, versionRow) {
  const search = buildSearchString(app);
  const searchAttr = search ? ` data-search="${escapeHtml(search)}"` : '';
  const androidMeta = versionRow?.android;
  const iosMeta = versionRow?.ios;

  return `    <tr${searchAttr}>
      <td class="logo"><img src="${escapeHtml(app.logo)}" alt="" width="72" height="72"></td>
      <td class="names">
        <div class="name-en">${escapeHtml(app.nameEn)}</div>
        <div class="name-zh">${escapeHtml(app.nameZh)}</div>
        <div class="name-pkg">${escapeHtml(app.packageName)}</div>
      </td>
      ${metaCell(androidMeta)}
      ${downloadCell(app.android?.url, { ios: false })}
      ${metaCell(iosMeta)}
      ${downloadCell(app.ios?.url, { ios: true })}
    </tr>`;
}

function versionsByPackage(versionsPayload) {
  if (!versionsPayload?.apps) return {};
  return Object.fromEntries(
    versionsPayload.apps.map((r) => [r.packageName, r])
  );
}

async function generateIndexHtml({ config, versionsPayload, outPath = DIST_INDEX_PATH }) {
  const template = await fs.readFile(TEMPLATE_PATH, 'utf8');
  const byPkg = versionsByPackage(versionsPayload);
  const rows = config.apps.map((app) =>
    renderAppRow(app, byPkg[app.packageName])
  );

  const html = template
    .replaceAll('{{PAGE_TITLE}}', escapeHtml(config.title || 'ONEBOT Applications'))
    .replace('{{APP_ROWS}}', rows.join('\n'));

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, html, 'utf8');
  return outPath;
}

module.exports = {
  generateIndexHtml,
  renderAppRow,
  TEMPLATE_PATH,
  DIST_DIR,
  DIST_INDEX_PATH,
};