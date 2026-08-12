import { loadReviewSources } from './write-path-review-lib.mjs'
const { review, frozen } = await loadReviewSources()
console.log(`AWPIR inventory (${review.existingWritePath.length} stages)`)
for (const row of review.existingWritePath) console.log(`${row.order}. ${row.stage}: ${row.filePath}#${row.symbol}`)
console.log(`Endpoint: ${review.exactEntryPoint.apiEndpoint}`)
console.log(`Firestore: ${review.exactEntryPoint.firestoreWriteCall}`)
console.log(`Service layer: ${review.exactEntryPoint.serviceLayer}`)
for (const [key, pin] of Object.entries(frozen)) console.log(`${key}: ${pin.actualSha256}`)
