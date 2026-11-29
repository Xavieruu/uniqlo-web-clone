import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    // 'admin' users can add, edit and delete products. Never set from a request body.
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    // Saved product ids (the numeric `id` of each product)
    wishlist: { type: [Number], default: [] },
  },
  { timestamps: true, versionKey: false }
)

export const User = mongoose.models.User || mongoose.model('User', userSchema)

export const toUserJSON = (u) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  role: u.role || 'user',
})
