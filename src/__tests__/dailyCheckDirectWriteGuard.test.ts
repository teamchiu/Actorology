import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';

it('deprecated direct Daily Check writer has no runtime source references', () => {
  const root = path.resolve('src');
  const references: string[] = [];
  const visit = (directory: string) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== '__tests__') visit(file);
      } else if (/\.[cm]?[jt]sx?$/.test(entry.name) && entry.name !== 'setupTests.ts' && !/\.(test|spec)\./.test(entry.name)) {
        const source = readFileSync(file, 'utf8');
        const matches = [...source.matchAll(/\bsaveCheckin\b/g)];
        if (path.relative(root, file).replaceAll('\\', '/') === 'services/firebaseService.ts') {
          expect(matches).toHaveLength(1); // retained declaration, never a caller
          expect(source).toMatch(/@deprecated[^\n]*\n\s*async saveCheckin/);
        } else if (matches.length) references.push(path.relative(root, file));
      }
    }
  };
  visit(root);
  expect(references).toEqual([]);
});
