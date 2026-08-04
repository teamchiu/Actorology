import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourcePath = path.join(root, 'shared', 'measurement-registry', 'master-registry.json')
const typesPath = path.join(root, 'shared', 'measurement-registry', 'types.ts')
const checkOnly = process.argv.includes('--check')

function markdownCell(value) {
  if (value === null) return 'none'
  if (Array.isArray(value)) return value.map(markdownCell).join(', ')
  return String(value).replaceAll('|', '\\|').replaceAll('\n', ' ')
}

const registryNotice = `> Status: **Development Master Draft**. This registry records candidate contracts only. It does not establish actual validation, runtime migration, composite or prediction authority, production individual access, or Firebase record changes. Scale statuses remain explicit. Service processing and research use require separate authorization and consent. Legacy aliases do not authorize migration.\n\n`

function document(title, body) {
  return `# ${title}\n\n${registryNotice}${body.trim()}\n`
}

function table(headers, rows) {
  return `| ${headers.join(' | ')} |\n| ${headers.map(() => '---').join(' | ')} |\n${rows.map((row) => `| ${row.map(markdownCell).join(' | ')} |`).join('\n')}`
}

export async function loadRegistrySource() {
  return JSON.parse(await readFile(sourcePath, 'utf8'))
}

export async function buildRegistryOutputs() {
  const [registry, sharedTypes] = await Promise.all([
    loadRegistrySource(),
    readFile(typesPath, 'utf8'),
  ])
  const metadataJson = `${JSON.stringify(registry.metadata, null, 2)}\n`
  const types = `// GENERATED from shared/measurement-registry/types.ts. Do not edit.\n${sharedTypes}`
  const adapter = `// GENERATED from shared/measurement-registry/master-registry.json. Do not edit.\nimport type { MasterRegistry } from './types.generated'\n\nexport const masterRegistry = ${JSON.stringify(registry, null, 2)} as const satisfies MasterRegistry\n`
  const metadata = registry.metadata
  const commonLimitations = [
    '- No item or scale has completed Actorlogy validation.',
    '- No candidate is an approved runtime questionnaire core item.',
    '- No calculation, composite, cutoff, risk, ranking, clearance, forecast, or prediction is authorized.',
    '- No runtime, Firestore record, Rules, endpoint, migration, backfill, or production access change is authorized.',
  ].join('\n')

  const docs = {
    'MASTER_REGISTRY.md': document('Actorlogy Canonical Master Registry', `${table(['Metadata', 'Value'], Object.entries(metadata))}\n\n## Counts\n\n${table(['Registry', 'Count'], [['Constructs', registry.constructs.length], ['Questions', registry.questions.length], ['Versions', registry.versions.length], ['Missing codes', registry.missingCodes.length], ['Roles', registry.accessMatrix.length], ['Legacy aliases', registry.legacyAliases.length]])}\n\n## Limitations\n\n${commonLimitations}`),
    'CONSTRUCT_REGISTRY.md': document('Construct Registry', `${table(['ID', 'Canonical name', 'Korean name', 'Domain', 'Data role', 'Validation', 'Evidence'], registry.constructs.map((entry) => [entry.constructId, entry.canonicalName, entry.canonicalNameKo, entry.domain, entry.dataRole, entry.validationStatus, entry.evidenceStatus]))}\n\nAll entries set \`medicalDiagnosticUse=false\`.`),
    'QUESTION_FIELD_DICTIONARY.md': document('Question and Field Dictionary', `${table(['Question', 'Field', 'Construct', 'Response type', 'Higher means', 'Recall', 'Validation', 'Score input', 'Production visible'], registry.questions.map((entry) => [entry.questionId, entry.fieldName, entry.constructId, entry.responseType, entry.higherMeans, entry.recallPeriod, entry.validationStatus, entry.scoreInput, entry.productionVisible]))}\n\nWording and anchors are candidate contracts and require their stated review or validation gate.`),
    'VERSION_REGISTRY.md': document('Version Registry', table(['Domain', 'Version', 'Status', 'Runtime authorized'], registry.versions.map((entry) => [entry.domain, entry.version, entry.status, entry.runtimeAuthorized]))),
    'MISSING_CODE_DICTIONARY.md': document('Missing Code Dictionary', `${table(['Code', 'Korean label', 'English label', 'Actor selectable', 'System generated', 'Valid response'], registry.missingCodes.map((entry) => [entry.code, entry.labelKo, entry.labelEn, entry.actorSelectable, entry.systemGenerated, entry.countsAsValidResponse]))}\n\nMissing values never become zero, NO, or a normal response.`),
    'ACCESS_MATRIX.md': document('Access Matrix', `${table(['Role', 'Scope', 'Own raw', 'Assigned individual', 'Research pseudonymized', 'Derived', 'Audit', 'Cross-user', 'Individual access', 'Conditions'], registry.accessMatrix.map((entry) => [entry.role, entry.scope, entry.ownRawResponses, entry.assignedProjectIndividualData, entry.pseudonymizedResearchData, entry.approvedDerivedData, entry.auditData, entry.crossUserAccess, entry.individualMeasurementAccess, entry.conditions]))}\n\nProduction has no individual Morning, Body, Support, Intervention, Outcome, Follow-up, or Trend access.`),
    'LEGACY_ALIAS_MATRIX.md': document('Legacy Alias Matrix', `${table(['Legacy field', 'Canonical candidate', 'Classification', 'Automatic migration', 'Rationale'], registry.legacyAliases.map((entry) => [entry.legacyField, entry.canonicalCandidate, entry.classification, entry.automaticMigrationAuthorized, entry.rationale]))}\n\nAlias registration is not migration approval. Existing records remain unchanged.`),
    'TRACEABILITY_MATRIX.md': document('Traceability Matrix', `${table(['Question', 'Construct', 'Field', 'Wording', 'Scale', 'Missing', 'Calculation', 'Dashboard', 'Validation', 'Analysis', 'Publication', 'App', 'Test'], registry.traceability.map((entry) => [entry.questionId, entry.constructId, entry.fieldName, entry.wordingVersion, entry.responseScale, entry.missingRule, entry.calculationRule, entry.dashboardRule, entry.validationStudy, entry.analysisVariable, entry.publicationOutput, entry.appComponent, entry.implementationTest]))}\n\n\`NOT_IMPLEMENTED\`, \`NOT_AUTHORIZED\`, \`VALIDATION_REQUIRED\`, and \`NOT_APPLICABLE\` are explicit states, not missing documentation.`),
    'STEP-1-LIMITATIONS.md': document('Step 1 Limitations', `${commonLimitations}\n- Support, exposure, intervention, outcome, and follow-up entries are registry references only; their runtime workflows are not implemented.\n- Researcher access requires separate consent, pseudonymization, minimization, and protocol approval.\n- System service access requires separately approved purpose and does not grant human viewing authority.\n- Existing aliases and composites are preserved without conversion or reverse inference.\n- Registry metadata is not included in the active implementation manifest by this step.`),
  }

  const outputs = new Map([
    [path.join(root, 'src', 'measurement', 'types.generated.ts'), types],
    [path.join(root, 'src', 'measurement', 'masterRegistry.generated.ts'), adapter],
    [path.join(root, 'functions', 'src', 'measurement', 'types.generated.ts'), types],
    [path.join(root, 'functions', 'src', 'measurement', 'masterRegistry.generated.ts'), adapter],
    [path.join(root, 'artifacts', 'measurement', 'master-registry.amr-1.0-draft.json'), metadataJson],
  ])
  for (const [name, contents] of Object.entries(docs)) {
    outputs.set(path.join(root, 'docs', 'actorlogy', 'measurement', name), contents)
  }
  return outputs
}

export async function checkRegistryOutputs(providedOutputs) {
  const outputs = providedOutputs ?? await buildRegistryOutputs()
  const mismatches = []
  for (const [target, expected] of outputs) {
    let actual
    try {
      actual = await readFile(target, 'utf8')
    } catch {
      mismatches.push(path.relative(root, target))
      continue
    }
    if (actual !== expected) mismatches.push(path.relative(root, target))
  }
  return mismatches
}

async function main() {
  const outputs = await buildRegistryOutputs()
  if (checkOnly) {
    const mismatches = await checkRegistryOutputs(outputs)
    if (mismatches.length) {
      console.error(`Registry drift detected:\n${mismatches.map((item) => `- ${item}`).join('\n')}`)
      process.exitCode = 1
      return
    }
    console.log(`Registry drift check PASS (${outputs.size} generated files)`)
    return
  }
  for (const [target, contents] of outputs) {
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, contents, 'utf8')
  }
  console.log(`Registry export PASS (${outputs.size} deterministic files)`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main()
}
