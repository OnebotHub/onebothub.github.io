const fs = require('fs/promises');
const path = require('path');
const { generateIndexHtml, DIST_INDEX_PATH, DIST_DIR } = require('./renderPage');

const ROOT = path.join(__dirname, '..');
const STATIC_DIRS = ['images', 'js'];
const ROOT_ASSETS = ['favicon.svg'];

async function copyStaticAssets() {
  for (const dir of STATIC_DIRS) {
    const src = path.join(ROOT, dir);
    await fs.cp(src, path.join(DIST_DIR, dir), { recursive: true });
  }
  for (const file of ROOT_ASSETS) {
    await fs.copyFile(path.join(ROOT, file), path.join(DIST_DIR, file));
  }
}

/** Full site output: docs/index.html + images + js (GitHub Pages /docs) */
async function buildDist({ config, versionsPayload }) {
  await fs.rm(DIST_DIR, { recursive: true, force: true });
  await fs.mkdir(DIST_DIR, { recursive: true });
  await copyStaticAssets();
  await generateIndexHtml({
    config,
    versionsPayload,
    outPath: DIST_INDEX_PATH,
  });
  return DIST_DIR;
}

module.exports = { buildDist, DIST_DIR, DIST_INDEX_PATH };