const fs = require('fs/promises');
const path = require('path');

const DEFAULT_CONFIG = path.join(__dirname, '..', 'data', 'apps.json');

async function loadAppsConfig(configPath = DEFAULT_CONFIG) {
  const raw = await fs.readFile(configPath, 'utf8');
  const data = JSON.parse(raw);
  if (!data.apps || !Array.isArray(data.apps)) {
    throw new Error('data/apps.json: missing apps array');
  }
  return data;
}

module.exports = { loadAppsConfig, DEFAULT_CONFIG };