#!/usr/bin/env node
const { runGenerate } = require('./generate');

runGenerate().catch((err) => {
  console.error(err);
  process.exit(1);
});