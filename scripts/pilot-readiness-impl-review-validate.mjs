import { loadReview, validateReview } from './pilot-readiness-impl-review-lib.mjs'

const review = await loadReview()
const errors = await validateReview(review)
if (errors.length) {
  errors.forEach(error => console.error(`FAIL: ${error}`))
  console.error(`Step 2K validator FAIL (${errors.length} failures)`)
  process.exitCode = 1
} else {
  console.log(`Step 2K validator PASS (${review.openGaps.length} gaps, ${review.implementationFileMatrix.length} file rows, ${review.externalChangeMatrix.length} external rows)`)
  console.log('Rules diff 0; Runtime diff 0; UI diff 0; Firebase config diff 0; APRR diff 0; frozen stack diff 0; Production implementation_allowlist unchanged')
  console.log('All implementation/production/cloud authority flags false; Firebase/Production access 0')
}
