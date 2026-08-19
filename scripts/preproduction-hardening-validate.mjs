import { loadReview, validateReview } from './preproduction-hardening-lib.mjs'

const review = await loadReview()
const errors = await validateReview(review)
if (errors.length) {
  errors.forEach(error => console.error(`FAIL: ${error}`))
  process.exitCode = 1
} else {
  console.log(`APPHR validation PASS (${Object.keys(review.frozenPins).length} frozen pins, ${review.threatScenarios.length} threats, ${review.emulatorHardeningMatrix.length} Emulator requirements, ${review.browserE2EMatrix.length} browser requirements)`)
  console.log('All implementation and production authority flags false; Body blocked; Support deferred; fail-closed design present')
}
