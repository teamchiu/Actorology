import { loadDiscovery, validateDiscovery } from './firebase-pilot-gate-a-lib.mjs'

const discovery = await loadDiscovery()
const errors = await validateDiscovery(discovery)
if (errors.length) {
  errors.forEach(error => console.error(`FAIL: ${error}`))
  console.error(`Gate A1 validator FAIL (${errors.length} failures)`)
  process.exitCode = 1
} else {
  console.log('Gate A1 repository evidence validator PASS')
  console.log('Exact Product Owner identity PASS; alternate Project ID selection disabled; project creation false')
  console.log('Runtime/Rules/UI/Firebase config diff 0; Production implementation_allowlist unchanged; Manifest integrity PASS')
  console.log('Projects created/deleted 0; billing links 0; IAM/Firebase/App Check changes 0; deploys 0; Firestore creation 0; Production data access 0')
  console.log(`Discovery final state: ${discovery.finalGate.result}`)
  console.log(`Gate A2: ${discovery.finalGate.gateA2Eligibility}`)
}
