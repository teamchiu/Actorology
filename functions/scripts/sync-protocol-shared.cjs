'use strict';

const fs = require('node:fs');
const path = require('node:path');

const files = ['contracts.ts', 'validation.ts', 'serviceConsent.ts'];
const source = path.resolve(__dirname, '../../shared/protocol');
const target = path.resolve(__dirname, '../src/protocol/_shared');

function verifyDirectory(directory, allowMissingFiles = false) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (!files.includes(entry.name) || !entry.isFile()) {
      throw new Error(`Unexpected entry: ${path.join(directory, entry.name)}`);
    }
  }
  if (!allowMissingFiles) {
    for (const name of files) {
      if (!entries.some(entry => entry.name === name)) throw new Error(`Missing file: ${path.join(directory, name)}`);
    }
  }
}

function main() {
  const args = process.argv.slice(2);
  const check = args.length === 1 && args[0] === '--check';
  if (!check && args.length) throw new Error('Usage: node sync-protocol-shared.cjs [--check]');

  if (!fs.existsSync(source)) {
    if (check) throw new Error(`Cannot compare without the source directory: ${source}`);
    verifyDirectory(target);
    console.log('Verified the three packaged protocol files.');
    return;
  }

  verifyDirectory(source);
  if (!check) {
    fs.mkdirSync(target, { recursive: true });
    verifyDirectory(target, true);
    for (const name of files) fs.copyFileSync(path.join(source, name), path.join(target, name));
  }
  verifyDirectory(target);
  for (const name of files) {
    const original = fs.readFileSync(path.join(source, name));
    const copy = fs.readFileSync(path.join(target, name));
    if (Buffer.compare(original, copy) !== 0) throw new Error(`Protocol copy differs: ${name}`);
  }
  console.log('Verified three byte-identical protocol files.');
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
