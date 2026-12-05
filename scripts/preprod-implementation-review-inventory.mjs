import { loadReview } from './preprod-implementation-review-lib.mjs'

const review = await loadReview()
console.log(`APHIR inventory PASS (${review.appCheckInventory.length} App Check surfaces, ${review.featureGateInventory.length} feature-gate surfaces, ${review.implementationFileMatrix.length} implementation matrix rows)`)
for (const row of review.appCheckInventory) console.log(`${row.filePath}#${row.symbol}: ${row.failureBehavior}`)
console.log(`Rules decision: ${review.firestoreRulesDecision.decision}`)
for (const [policy, decision] of Object.entries(review.directReadDecision)) console.log(`${policy}: ${decision}`)
