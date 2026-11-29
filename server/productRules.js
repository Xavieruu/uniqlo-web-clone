// Validation rules for products created or edited by an admin.

export const CATEGORIES = ['outerwear', 'down', 'tshirts', 'fleece', 'shirts', 'bottoms', 'innerwear', 'dresses']
export const GENDERS = ['Women', 'Men', 'Kids', 'Baby']
export const COLORS = ['Black', 'Navy', 'Beige', 'Brown', 'Olive', 'White', 'Pink', 'Gray']

const ADULT_SIZES = ['XS', 'S', 'M', 'L', 'XL']
const KIDS_SIZES = ['110', '120', '130', '140', '150']
const BABY_SIZES = ['60', '70', '80', '90']

export const defaultSizes = (genders) =>
  genders.includes('Baby') ? BABY_SIZES : genders.includes('Kids') ? KIDS_SIZES : ADULT_SIZES

const uniqueStrings = (v) =>
  Array.isArray(v) ? [...new Set(v.map((x) => String(x).trim()).filter(Boolean))] : []

// Returns { error } or { value } — value only ever contains the fields we allow.
export function validateProduct(body) {
  const b = body && typeof body === 'object' ? body : {}

  if (typeof b.name !== 'string') return { error: 'Please enter a product name (max 100 characters).' }
  const name = b.name.trim()
  if (!name || name.length > 100) return { error: 'Please enter a product name (max 100 characters).' }

  const category = String(b.category ?? '')
  if (!CATEGORIES.includes(category)) return { error: `Category must be one of: ${CATEGORIES.join(', ')}.` }

  const price = Number(b.price)
  if (!Number.isInteger(price) || price < 0 || price > 1000000) {
    return { error: 'Price must be a whole number between 0 and 1,000,000.' }
  }

  const genders = uniqueStrings(b.genders)
  if (genders.length === 0 || !genders.every((g) => GENDERS.includes(g))) {
    return { error: `Pick at least one gender from: ${GENDERS.join(', ')}.` }
  }

  const colors = uniqueStrings(b.colors)
  if (colors.length === 0 || !colors.every((c) => COLORS.includes(c))) {
    return { error: `Pick at least one color from: ${COLORS.join(', ')}.` }
  }

  // Sizes are optional: if left empty we use the standard sizes for the chosen genders.
  let sizes = uniqueStrings(b.sizes)
  if (sizes.length === 0) sizes = defaultSizes(genders)
  if (sizes.length > 12 || sizes.some((s) => s.length > 6)) {
    return { error: 'Use at most 12 sizes, each up to 6 characters (for example S, M, L).' }
  }

  return { value: { name, category, price, genders, colors, sizes } }
}
