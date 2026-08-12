import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import { buildQuestionnaireOutputs, questionnaireCounts } from '../../scripts/questionnaire-export.mjs'
import { loadQuestionnaireSource } from '../../scripts/questionnaire-lib.mjs'

function findOutput(outputs: Map<string, string>, name: string) {
  const match = [...outputs].find(([file]) => file.replaceAll('\\', '/').endsWith(`/docs/actorlogy/questionnaire/${name}`))
  if (!match) throw new Error(`Missing generated questionnaire document: ${name}`)
  return match
}

describe('questionnaire documentation exporter', () => {
  it('derives the canonical 10 ASDC + 1 APEX = 11 count from frozen AQD', async () => {
    const source = await loadQuestionnaireSource()
    expect(questionnaireCounts(source)).toEqual({ morning: 10, exposure: 1, total: 11 })
  })

  it('keeps both count documents byte-equal to deterministic generated output', async () => {
    const first = await buildQuestionnaireOutputs()
    const second = await buildQuestionnaireOutputs()
    for (const name of ['QUESTIONNAIRE_OVERVIEW.md', 'STEP-2B-LIMITATIONS.md']) {
      const [file, expected] = findOutput(first, name)
      expect(findOutput(second, name)[1]).toBe(expected)
      expect(await readFile(file, 'utf8')).toBe(expected)
      expect(expected).toContain('- ASDC-Q-0.1 Morning Questionnaire: 10')
      expect(expected).toContain('- APEX-Q-0.1 Exposure Questionnaire Draft: 1')
      expect(expected).toContain('- Total: 11')
      expect(expected).not.toMatch(/11 ASDC|approval narrative|Governance count discrepancy|Product Owner correction/i)
    }
  })
})
