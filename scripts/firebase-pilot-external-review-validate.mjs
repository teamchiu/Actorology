import { loadReview, validateReview } from './firebase-pilot-external-review-lib.mjs'

const review = await loadReview()
const errors = await validateReview(review)
if (errors.length) {
  errors.forEach(error => console.error(`FAIL: ${error}`))
  console.error(`Step 2M AFECR validator FAIL (${errors.length} failures)`)
  process.exitCode = 1
} else {
  console.log(`Step 2M AFECR validator PASS (${review.externalChangeMatrix.length} external rows, ${review.hostedE2E.cases.length} hosted cases, ${review.securityMonitoring.events.length} alert mappings, ${review.dependencySecurity.advisories.length} High advisory dispositions)`)
  console.log('Runtime/Functions source/UI/Rules/Firebase config/tests/dependency versions/Step 2L frozen/APRR/APRIR/canonical stack/Production allowlist diff 0')
  console.log('Firebase access/create/mutation 0; IAM mutation 0; hosted network 0; deployment 0; real token/data 0; deletion 0; external alert delivery 0')
  console.log(`External readiness: ${review.finalGate.externalChangeReadiness}; ${review.finalGate.eligibility}`)
}
