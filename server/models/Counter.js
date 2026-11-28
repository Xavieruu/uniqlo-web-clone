import mongoose from 'mongoose'

// Atomic counter used to give orders friendly numbers (#1, #2, #3...).
const counterSchema = new mongoose.Schema({
  _id: { type: String },
  seq: { type: Number, default: 0 },
})

export const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema)

export async function nextSeq(name) {
  const doc = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  )
  return doc.seq
}
