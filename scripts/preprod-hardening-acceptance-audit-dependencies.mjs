import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const runAudit = command => {
  try {
    return JSON.parse(execFileSync(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', command], {
      cwd: root, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024,
    }))
  } catch (error) {
    const stdout = typeof error?.stdout === 'string' ? error.stdout : ''
    if (!stdout.trim()) throw error
    return JSON.parse(stdout)
  }
}

const rootAudit = runAudit('npm.cmd audit --json')
const functionsAudit = runAudit('npm.cmd --prefix functions audit --json')
const rootPackage = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
const functionsPackage = JSON.parse(await readFile(path.join(root, 'functions', 'package.json'), 'utf8'))
const appSource = await readFile(path.join(root, 'src', 'App.tsx'), 'utf8')
const functionSources = execFileSync('git', ['ls-files', 'functions/src'], { cwd: root, encoding: 'utf8' })
  .split(/\r?\n/).filter(Boolean)
const functionsText = (await Promise.all(functionSources.map(relative => readFile(path.join(root, relative), 'utf8')))).join('\n')
const summarize = (audit, scope) => Object.values(audit.vulnerabilities ?? {}).map(item => ({
  dependency: item.name,
  severity: item.severity,
  direct: Boolean(item.isDirect),
  dependencyClass: scope === 'functions'
    ? (functionsPackage.dependencies?.[item.name] ? 'RUNTIME_DIRECT' : 'RUNTIME_TRANSITIVE')
    : (rootPackage.dependencies?.[item.name] ? 'RUNTIME_DIRECT' : rootPackage.devDependencies?.[item.name] ? 'DEV_DIRECT' : 'TRANSITIVE'),
  advisories: item.via.filter(value => typeof value === 'object').map(value => ({ title: value.title, url: value.url, severity: value.severity })),
  fixAvailable: item.fixAvailable,
}))
const rootFindings = summarize(rootAudit, 'root')
const functionsFindings = summarize(functionsAudit, 'functions')
const reactRouterRscModeUsed = /RouterProvider|createBrowserRouter|react-server|\baction\s*:/.test(appSource)
const functionsStorageUsed = /firebase-admin\/storage|getStorage\(|\.bucket\(|@google-cloud\/storage/.test(functionsText)
const highRuntimeReview = [
  {
    dependency: 'react-router-dom/react-router',
    scope: 'WEB_RUNTIME_DIRECT',
    advisory: 'GHSA-qwww-vcr4-c8h2',
    currentPilotPathEvidence: reactRouterRscModeUsed ? 'RSC_OR_DATA_ACTION_TOKEN_FOUND' : 'BROWSER_ROUTER_ONLY_NO_RSC_ACTION_PATH_FOUND',
    confirmedDirectPilotImpact: reactRouterRscModeUsed,
    recommendedDisposition: 'REVIEW_AND_UPGRADE_IN_STEP_2J_BEFORE_PILOT',
  },
  {
    dependency: 'fast-xml-parser',
    scope: 'FUNCTIONS_RUNTIME_TRANSITIVE_VIA_FIREBASE_ADMIN_STORAGE',
    advisory: 'GHSA-8r6m-32jq-jx6q',
    currentPilotPathEvidence: functionsStorageUsed ? 'STORAGE_IMPORT_OR_BUCKET_USE_FOUND' : 'NO_STORAGE_IMPORT_OR_BUCKET_USE_FOUND',
    confirmedDirectPilotImpact: functionsStorageUsed,
    recommendedDisposition: 'REVIEW_AND_UPGRADE_IN_STEP_2J_BEFORE_PILOT',
  },
]
const output = {
  evidenceId: 'STEP-2I-HARDENING-ACCEPTANCE-DEPENDENCY-ADVISORY',
  version: '1.0.0', date: '2026-08-19', status: 'REVERIFIED',
  root: { metadata: rootAudit.metadata, findings: rootFindings },
  functions: { metadata: functionsAudit.metadata, findings: functionsFindings },
  highRuntimeReview,
  criticalCount: (rootAudit.metadata?.vulnerabilities?.critical ?? 0) + (functionsAudit.metadata?.vulnerabilities?.critical ?? 0),
  confirmedPilotBlockingHighRuntimeAdvisory: highRuntimeReview.some(item => item.confirmedDirectPilotImpact),
  recommendedDisposition: 'NO_AUTOMATIC_FIX; COMPLETE_SCOPED_DEPENDENCY_UPGRADE_REVIEW_BEFORE_PRODUCTION_PILOT',
}
const targetDir = path.join(root, 'artifacts', 'preproduction-hardening-acceptance-audit')
await mkdir(targetDir, { recursive: true })
await writeFile(path.join(targetDir, 'dependency-advisory-evidence.json'), `${JSON.stringify(output, null, 2)}\n`, 'utf8')
console.log(`Dependency advisory REVERIFIED: root=${rootAudit.metadata.vulnerabilities.total}, functions=${functionsAudit.metadata.vulnerabilities.total}, critical=${output.criticalCount}, confirmedPilotBlockingHigh=${output.confirmedPilotBlockingHighRuntimeAdvisory}`)
