import { loadReview, validateReview } from './preproduction-hardening-lib.mjs'

const review = await loadReview()
const errors = await validateReview(review)
if (errors.length) {
  errors.forEach(error => console.error(`FAIL: ${error}`))
  process.exitCode = 1
} else {
  console.log(`APPHR inventory PASS (${review.appCheckReview.inventory.length} App Check findings, ${review.firestoreRulesInventory.length} Rules resources)`)
  for (const row of review.appCheckReview.inventory) console.log(`${row.classification}: ${row.filePath}#${row.symbol}`)
  for (const row of review.directReadPolicy) console.log(`${row.policy}: ${row.decision}`)
}
