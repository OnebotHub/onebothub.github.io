#!/usr/bin/env node
const fs = require('fs/promises');
const path = require('path');

const { loadAppsConfig } = require('../lib/loadConfig');
const { appToSyncTargets } = require('../lib/syncTargets');
const { fetchAndroidFromApkPure } = require('../lib/apkPure');
const { fetchAndroidFromHtmlPage } = require('../lib/htmlSource');
const { fetchIosFromAppStore } = require('../lib/appStore');
const { buildDist } = require('../lib/buildDist');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const VERSIONS_JSON = path.join(DATA_DIR, 'versions.json');

const sleep = (min = 800, max = 1600) => {
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise((resolve) => setTimeout(resolve, delay));
};

function parseArgs(argv) {
  const opts = { fromCache: false };
  for (const arg of argv.slice(2)) {
    if (arg === '--from-cache') opts.fromCache = true;
    else if (arg === '--help' || arg === '-h') opts.help = true;
  }
  return opts;
}

async function loadCache() {
  const raw = await fs.readFile(VERSIONS_JSON, 'utf8');
  return JSON.parse(raw);
}

async function syncFromNetwork(appsConfig) {
  const results = [];
  const targets = appsConfig.apps.map(appToSyncTargets);

  for (let i = 0; i < targets.length; i++) {
    const app = targets[i];
    const row = {
      packageName: app.packageName,
      android: null,
      ios: null,
    };

    process.stdout.write(
      `[${i + 1}/${targets.length}] ${app.packageName}\n`
    );

    if (app.android.fetchApkPure) {
      const pkg = app.android.apkpurePackage || app.packageName;
      process.stdout.write(`  Android (APKPure ${pkg}) … `);
      try {
        row.android = await fetchAndroidFromApkPure(pkg);
        console.log(
          `${row.android.version}  ${row.android.releaseDateDisplay}`
        );
      } catch (err) {
        row.android = { ok: false, error: err.message };
        console.log(`error: ${err.message}`);
      }
      await sleep();
    } else if (app.android.fetchHtml) {
      process.stdout.write(`  Android (HTML ${app.android.href}) … `);
      try {
        row.android = await fetchAndroidFromHtmlPage(app.android.href);
        console.log(
          `${row.android.version}  ${row.android.releaseDateDisplay || '—'}`
        );
      } catch (err) {
        row.android = { ok: false, error: err.message, href: app.android.href };
        console.log(`error: ${err.message}`);
      }
      await sleep();
    } else if (app.android.href) {
      row.android = {
        ok: false,
        skipped: true,
        reason: 'unsupported apk link',
        href: app.android.href,
      };
      console.log('  Android: skipped (unsupported link)');
    }

    if (app.ios.fetch) {
      process.stdout.write(`  iOS (App Store ${app.ios.appId}) … `);
      try {
        row.ios = await fetchIosFromAppStore(
          app.ios.appId,
          app.ios.country
        );
        console.log(`${row.ios.version}  ${row.ios.releaseDateDisplay}`);
      } catch (err) {
        row.ios = { ok: false, error: err.message };
        console.log(`error: ${err.message}`);
      }
      if (i < targets.length - 1) await sleep();
    } else {
      console.log('  iOS: skipped (no App Store link)');
    }

    results.push(row);
  }

  return {
    fetchedAt: new Date().toISOString(),
    apps: results,
  };
}

function printHelp() {
  console.log(`Usage: node scripts/sync-versions.js [options]

Reads data/apps.json, updates data/versions.json, rebuilds docs/.

Options:
  --from-cache   Rebuild docs/ from cache only (no network)
  -h, --help
`);
}

async function main() {
  const opts = parseArgs(process.argv);
  if (opts.help) {
    printHelp();
    return;
  }

  const config = await loadAppsConfig();

  if (opts.fromCache) {
    const cached = await loadCache();
    await buildDist({ config, versionsPayload: cached });
    console.log(`Rebuilt docs/ from cache (${cached.apps.length} apps)`);
    return;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  const payload = await syncFromNetwork(config);
  await fs.writeFile(VERSIONS_JSON, JSON.stringify(payload, null, 2), 'utf8');
  await buildDist({ config, versionsPayload: payload });

  const androidOk = payload.apps.filter((a) => a.android?.ok).length;
  const iosOk = payload.apps.filter((a) => a.ios?.ok).length;
  console.log(`\nSaved ${VERSIONS_JSON}`);
  console.log(
    `Built docs/ — Android: ${androidOk}/${config.apps.length}, iOS: ${iosOk}/${config.apps.length}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});