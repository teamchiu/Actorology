import { loadReview, validateReview } from './preprod-implementation-review-lib.mjs'

const review = await loadReview()
const errors = await validateReview(review)
if (errors.length) {
  errors.forEach(error => console.error(`FAIL: ${error}`))
  process.exitCode = 1
} else {
  console.log(`APHIR validation PASS (${Object.keys(review.frozenPins).length} frozen pins, ${review.implementationFileMatrix.length} file rows, ${review.threatControlTraceability.length} threat mappings)`)
  console.log('Manifest integrity PASS; all implementation/production authority flags false; direct reads inactive; production project unresolved; Rules unchanged')
}
