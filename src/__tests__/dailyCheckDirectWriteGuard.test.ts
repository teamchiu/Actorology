import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';

it('ships no direct Daily Check writer or runtime references to it', () => {
  const root = path.resolve('src');
  const references: string[] = [];
  const visit = (directory: string) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== '__tests__') visit(file);
      } else if (/\.[cm]?[jt]sx?$/.test(entry.name) && entry.name !== 'setupTests.ts' && !/\.(test|spec)\./.test(entry.name)) {
        const source = readFileSync(file, 'utf8');
        if (/\bsaveCheckin\b/.test(source)) references.push(path.relative(root, file));
      }
    }
  };
  visit(root);
  expect(references).toEqual([]);
});
