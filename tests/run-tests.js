#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import url from 'url';
import assert from 'assert';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const tests = [];

function test(name, fn) {
  tests.push({ name, fn, type: 'unit' });
}

function property(name, fn) {
  tests.push({ name, fn, type: 'property' });
}

// Expose helpers globally for test modules
globalThis.test = test;
globalThis.property = property;
globalThis.assert = assert;

const testFiles = fs
  .readdirSync(__dirname)
  .filter((file) => file.endsWith('.test.js'));

for (const file of testFiles) {
  await import(path.join(__dirname, file));
}

let failures = 0;
for (const { name, fn, type } of tests) {
  try {
    await fn();
    console.log(`PASS [${type}] ${name}`);
  } catch (err) {
    failures += 1;
    console.error(`FAIL [${type}] ${name}`);
    console.error(err.stack || err.toString());
  }
}

if (failures > 0) {
  console.error(`\n${failures} test(s) failed.`);
  process.exit(1);
} else {
  console.log(`\nAll ${tests.length} test(s) passed.`);
}
