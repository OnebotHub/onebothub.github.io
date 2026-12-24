#!/usr/bin/env node
const fs = require('fs/promises');
const path = require('path');

const { loadAppsConfig } = require('../lib/loadConfig');
const { buildDist } = require('../lib/buildDist');

const VERSIONS_JSON = path.join(__dirname, '..', 'data', 'versions.json');

async function loadVersionsOptional() {
  try {
    const raw = await fs.readFile(VERSIONS_JSON, 'utf8');
    return JSON.parse(raw);
  } catch {
    return { apps: [] };
  }
}

async function runGenerate() {
  const config = await loadAppsConfig();
  const versions = await loadVersionsOptional();
  const dist = await buildDist({ config, versionsPayload: versions });
  console.log(`Built ${dist}/ (${config.apps.length} apps)`);
}

if (require.main === module) {
  runGenerate().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { runGenerate };