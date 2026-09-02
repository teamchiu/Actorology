import { loadReview, validateReview } from './firebase-pilot-external-review-lib.mjs'

const review = await loadReview()
const errors = await validateReview(review)
if (errors.length) {
  errors.forEach(error => console.error(`FAIL: ${error}`))
  console.error(`Step 2M AFECR validator FAIL (${errors.length} failures)`)
  process.exitCode = 1
} else {
  console.log(`Step 2M Gate A-G validator PASS (${review.externalChangeGates.length} gates, ${review.blockers.length} causally assigned blockers, ${review.externalChangeMatrix.length} external rows, ${review.hostedE2E.cases.length} hosted cases)`)
  console.log('Gate A-G/prerequisites/earliest blocker mapping PASS; Gen2=Gate C; endedAt=Gate F; Legacy idempotency before Gate F; dependency disposition before Gate D; Project ID before Gate A')
  console.log('Runtime/Functions source/UI/Rules/Firebase config/tests/dependency versions/Step 2L frozen/APRR/APRIR/canonical stack/Production allowlist diff 0; Manifest integrity PASS')
  console.log('Firebase access/create/mutation 0; IAM mutation 0; hosted network 0; deployment 0; real token/data 0; deletion 0; external alert delivery 0')
  console.log('STEP 2M EXTERNAL CHANGE GATE DECOMPOSITION CORRECTION PASS')
  console.log('STEP 2M REVIEW PACKAGE = ACCEPTED AS BLOCKED BASELINE')
  console.log(review.finalGate.eligibility)
}
