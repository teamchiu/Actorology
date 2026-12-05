import { loadReviewSources, validateReview } from './write-path-review-lib.mjs'
const sources = await loadReviewSources()
const errors = await validateReview(sources)
if (errors.length) { errors.forEach(error => console.error(error)); process.exitCode = 1 }
else console.log(`AWPIR validation PASS (${sources.review.existingWritePath.length} path stages, ${sources.review.securityBoundaries.length} security boundaries, ${sources.review.threatScenarios.length} threats)`)
