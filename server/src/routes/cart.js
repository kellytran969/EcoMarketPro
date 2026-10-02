const express = require('express');
const { body } = require('express-validator');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { authenticate } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();
router.use(authenticate);

async function getCart(userId) {
  let cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
}

function summarize(cart) {
  const items = cart.items
    .filter((i) => i.product)
    .map((i) => ({
      product: i.product,
      qty: i.qty,
      lineTotalCents: i.product.priceCents * i.qty,
    }));
  const subtotalCents = items.reduce((s, i) => s + i.lineTotalCents, 0);
  const itemCount = items.reduce((s, i) => s + i.qty, 0);
  return { items, subtotalCents, itemCount };
}

// GET /api/cart
router.get('/', async (req, res, next) => {
  try {
    res.json({ cart: summarize(await getCart(req.user._id)) });
  } catch (err) {
    next(err);
  }
});

// POST /api/cart/items { productId, qty }
router.post(
  '/items',
  [
    body('productId').notEmpty().withMessage('productId is required'),
    body('qty').optional().isInt({ min: 1, max: 99 }).toInt(),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const product = await Product.findOne({
        _id: req.body.productId,
        isActive: true,
      });
      if (!product) return res.status(404).json({ error: 'Product not found' });

      const qty = req.body.qty || 1;
      const cart = await getCart(req.user._id);
      const existing = cart.items.find(
        (i) => i.product._id.toString() === product._id.toString()
      );
      if (existing) {
        existing.qty = Math.min(existing.qty + qty, 99);
      } else {
        cart.items.push({ product: product._id, qty });
      }
      await cart.save();
      await cart.populate('items.product');
      res.status(201).json({ cart: summarize(cart) });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/cart/items/:productId { qty }
router.put(
  '/items/:productId',
  [body('qty').isInt({ min: 0, max: 99 }).toInt()],
  handleValidation,
  async (req, res, next) => {
    try {
      const cart = await getCart(req.user._id);
      const item = cart.items.find(
        (i) => i.product._id.toString() === req.params.productId
      );
      if (!item) return res.status(404).json({ error: 'Item not in cart' });
      if (req.body.qty === 0) {
        cart.items = cart.items.filter((i) => i !== item);
      } else {
        item.qty = req.body.qty;
      }
      await cart.save();
      await cart.populate('items.product');
      res.json({ cart: summarize(cart) });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/cart/items/:productId
router.delete('/items/:productId', async (req, res, next) => {
  try {
    const cart = await getCart(req.user._id);
    cart.items = cart.items.filter(
      (i) => i.product._id.toString() !== req.params.productId
    );
    await cart.save();
    await cart.populate('items.product');
    res.json({ cart: summarize(cart) });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/cart — clear
router.delete('/', async (req, res, next) => {
  try {
    const cart = await getCart(req.user._id);
    cart.items = [];
    await cart.save();
    res.json({ cart: summarize(cart) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
module.exports.getCart = getCart;
module.exports.summarize = summarize;
