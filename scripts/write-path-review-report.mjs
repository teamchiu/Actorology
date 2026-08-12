import { buildOutputs } from './write-path-review-export.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
for (const [target, content] of await buildOutputs()) { await mkdir(path.dirname(target), { recursive: true }); await writeFile(target, content) }
console.log('AWPIR deterministic report generated')
