import { Router } from 'express'
import { User } from '../models/User.js'
import { Product } from '../models/Product.js'
import { requireAuth } from '../auth.js'

const router = Router()
router.use(requireAuth)

const getIds = async (userId) => {
  const user = await User.findById(userId).select('wishlist').lean()
  return (user?.wishlist ?? []).slice().sort((a, b) => a - b)
}

router.get('/', async (req, res) => res.json({ ids: await getIds(req.userId) }))

// Toggle: adds if missing, removes if present
router.post('/:productId', async (req, res) => {
  const productId = Number(req.params.productId)
  if (!Number.isInteger(productId) || !(await Product.exists({ id: productId }))) {
    return res.status(404).json({ error: 'Product not found.' })
  }

  const alreadySaved = await User.exists({ _id: req.userId, wishlist: productId })
  await User.updateOne(
    { _id: req.userId },
    alreadySaved ? { $pull: { wishlist: productId } } : { $addToSet: { wishlist: productId } }
  )
  res.json({ liked: !alreadySaved, ids: await getIds(req.userId) })
})

export default router
