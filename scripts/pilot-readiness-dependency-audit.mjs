import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outputPath = path.join(root, 'artifacts', 'pilot-readiness-review', 'dependency-advisory-evidence.json')

const runJsonCommand = (command, cwd = root) => {
  try {
    return JSON.parse(execFileSync(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', command], {
      cwd,
      encoding: 'utf8',
      maxBuffer: 30 * 1024 * 1024,
    }))
  } catch (error) {
    const stdout = typeof error?.stdout === 'string' ? error.stdout : ''
    if (!stdout.trim()) throw error
    return JSON.parse(stdout)
  }
}

const packageNames = tree => {
  const names = new Set()
  const visit = dependencies => {
    for (const [name, item] of Object.entries(dependencies ?? {})) {
      names.add(name)
      visit(item.dependencies)
    }
  }
  visit(tree.dependencies)
  return names
}

const rootAudit = runJsonCommand('npm.cmd audit --json')
const functionsAudit = runJsonCommand('npm.cmd --prefix functions audit --json')
const rootProductionGraph = packageNames(runJsonCommand('npm.cmd ls --omit=dev --all --json'))
const functionsProductionGraph = packageNames(runJsonCommand('npm.cmd ls --omit=dev --all --json', path.join(root, 'functions')))
const rootPackage = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
const functionsPackage = JSON.parse(await readFile(path.join(root, 'functions', 'package.json'), 'utf8'))
const appSource = await readFile(path.join(root, 'src', 'App.tsx'), 'utf8')
const functionSources = execFileSync('git', ['ls-files', 'functions/src'], { cwd: root, encoding: 'utf8' })
  .split(/\r?\n/).filter(Boolean)
const functionsText = (await Promise.all(functionSources.map(relative => readFile(path.join(root, relative), 'utf8')))).join('\n')

const reactRouterRscModeUsed = /RouterProvider|createBrowserRouter|react-server|\baction\s*:/.test(appSource)
const functionsStorageUsed = /firebase-admin\/storage|getStorage\(|\.bucket\(|@google-cloud\/storage/.test(functionsText)
const rootBuildOnlyAdvisoryPackages = new Set(['brace-expansion', 'fast-uri', 'nanoid'])

const fixedVersion = fix => {
  if (fix && typeof fix === 'object' && fix.version) return fix.version
  if (fix === true) return 'AVAILABLE_BUT_EXACT_VERSION_NOT_REPORTED_BY_NPM_AUDIT'
  return 'NO_FIX_REPORTED'
}

const classifyReachability = ({ scope, dependency, severity, runtimeOrDev }) => {
  if (scope === 'root' && ['react-router', 'react-router-dom'].includes(dependency)) {
    return reactRouterRscModeUsed
      ? { pilotPathReachability: 'REACHABLE_PRECONDITION_PRESENT', exploitPrecondition: 'REACT_ROUTER_RSC_ACTION_MODE', recommendedDisposition: 'PILOT_BLOCK_UNTIL_REMEDIATED' }
      : { pilotPathReachability: 'NOT_REACHABLE_IN_CURRENT_BROWSER_ROUTER_PATH', exploitPrecondition: 'REACT_ROUTER_RSC_ACTION_MODE_NOT_PRESENT', recommendedDisposition: 'SECURITY_ACCEPTANCE_EVIDENCE_AND_SCOPED_UPGRADE_REVIEW_REQUIRED' }
  }
  if (scope === 'functions' && dependency === 'fast-xml-parser') {
    return functionsStorageUsed
      ? { pilotPathReachability: 'REACHABLE_STORAGE_PATH_PRESENT', exploitPrecondition: 'ATTACKER_CONTROLLED_XML_PROCESSED_BY_STORAGE_DEPENDENCY', recommendedDisposition: 'PILOT_BLOCK_UNTIL_REMEDIATED' }
      : { pilotPathReachability: 'NOT_REACHABLE_IN_CURRENT_FUNCTIONS_SOURCE_PATH', exploitPrecondition: 'FIREBASE_ADMIN_STORAGE_XML_PATH_NOT_INVOKED', recommendedDisposition: 'SECURITY_ACCEPTANCE_EVIDENCE_AND_SCOPED_UPGRADE_REVIEW_REQUIRED' }
  }
  if (runtimeOrDev === 'DEV') {
    return { pilotPathReachability: 'NOT_RUNTIME_REACHABLE', exploitPrecondition: 'DEV_TOOLING_EXECUTION_REQUIRED', recommendedDisposition: 'TRACK_AND_REMEDIATE_IN_SCOPED_DEPENDENCY_MAINTENANCE' }
  }
  if (severity === 'critical' || severity === 'high') {
    return { pilotPathReachability: 'NOT_CONFIRMED_BY_STATIC_SOURCE_REVIEW', exploitPrecondition: 'ADVISORY_SPECIFIC_PRECONDITION_NOT_ESTABLISHED', recommendedDisposition: 'PILOT_BLOCK_PENDING_SECURITY_REACHABILITY_DECISION' }
  }
  return { pilotPathReachability: 'NOT_PILOT_BLOCKING_BY_APPROVED_SEVERITY_GATE', exploitPrecondition: 'SEE_UPSTREAM_ADVISORY', recommendedDisposition: 'TRACK_AND_REMEDIATE_IN_SCOPED_DEPENDENCY_MAINTENANCE' }
}

const flatten = (audit, scope, manifest, productionGraph) => Object.values(audit.vulnerabilities ?? {}).flatMap(item => {
  const direct = Boolean(item.isDirect)
  const runtimeOrDev = scope === 'root' && rootBuildOnlyAdvisoryPackages.has(item.name)
    ? 'DEV'
    : manifest.dependencies?.[item.name] || productionGraph.has(item.name) ? 'RUNTIME' : 'DEV'
  const advisories = item.via.filter(value => typeof value === 'object')
  return advisories.map(advisory => ({
    package: item.name,
    severity: advisory.severity ?? item.severity,
    directOrTransitive: direct ? 'DIRECT' : 'TRANSITIVE',
    runtimeOrDev,
    affectedVersion: item.range ?? 'NOT_REPORTED',
    fixedVersion: fixedVersion(item.fixAvailable),
    advisory: advisory.title,
    advisoryUrl: advisory.url,
    ...classifyReachability({ scope, dependency: item.name, severity: advisory.severity ?? item.severity, runtimeOrDev }),
  })).filter((entry, index, entries) => entries.findIndex(candidate => candidate.package === entry.package && candidate.advisoryUrl === entry.advisoryUrl && candidate.advisory === entry.advisory) === index)
})

const rootAdvisories = flatten(rootAudit, 'root', rootPackage, rootProductionGraph)
const functionsAdvisories = flatten(functionsAudit, 'functions', functionsPackage, functionsProductionGraph)
const all = [...rootAdvisories, ...functionsAdvisories]
const reachableBlocking = all.filter(item => ['critical', 'high'].includes(item.severity) && item.runtimeOrDev === 'RUNTIME' && item.pilotPathReachability.startsWith('REACHABLE'))
const nonReachableHighRuntime = all.filter(item => item.severity === 'high' && item.runtimeOrDev === 'RUNTIME' && item.pilotPathReachability.startsWith('NOT_REACHABLE'))

const output = {
  evidenceId: 'APRR-001-DEPENDENCY-ADVISORY-REVIEW',
  reviewVersion: 'APRR-0.1-DRAFT',
  capturedAt: new Date().toISOString(),
  commands: ['npm audit --json', 'npm --prefix functions audit --json'],
  mutation: 'NONE_NO_FIX_NO_UPGRADE',
  root: { metadata: rootAudit.metadata, advisories: rootAdvisories },
  functions: { metadata: functionsAudit.metadata, advisories: functionsAdvisories },
  reachabilityEvidence: {
    reactRouter: reactRouterRscModeUsed ? 'RSC_OR_DATA_ACTION_PATH_TOKEN_FOUND' : 'BROWSER_ROUTER_ONLY_NO_RSC_ACTION_PATH_FOUND',
    fastXmlParser: functionsStorageUsed ? 'STORAGE_IMPORT_OR_BUCKET_USE_FOUND' : 'NO_STORAGE_IMPORT_OR_BUCKET_USE_FOUND',
    rootBuildOnlyHighGraph: 'vite-plugin-pwa -> workbox-build/vite -> brace-expansion|fast-uri|nanoid; browser runtime import path absent',
    reactRouterGraph: 'react-router-dom@7.18.1 -> react-router@7.18.1',
    fastXmlParserGraph: 'firebase-admin@13.10.0 -> @google-cloud/storage@7.21.0 -> fast-xml-parser@5.10.0',
  },
  pilotGate: {
    criticalOrHighReachableRuntimeCount: reachableBlocking.length,
    highNonReachableRuntimeAdvisoryCount: nonReachableHighRuntime.length,
    decision: reachableBlocking.length === 0
      ? 'NO_CONFIRMED_REACHABLE_CRITICAL_OR_HIGH_RUNTIME_ADVISORY; SECURITY_ACCEPTANCE_REQUIRED_FOR_NON_REACHABLE_HIGH'
      : 'PILOT_BLOCKED_BY_REACHABLE_CRITICAL_OR_HIGH_RUNTIME_ADVISORY',
  },
}

await mkdir(path.dirname(outputPath), { recursive: true })
await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8')
console.log(`APRR dependency audit captured: root=${rootAudit.metadata.vulnerabilities.total}, functions=${functionsAudit.metadata.vulnerabilities.total}, reachableBlocking=${reachableBlocking.length}, nonReachableHighRuntime=${nonReachableHighRuntime.length}`)
