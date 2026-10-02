const express = require('express');
const { authenticate, requireAdmin } = require('../middleware/auth');
const Order = require('../models/Order');

const router = express.Router();
router.use(authenticate);

// GET /api/orders — own orders, newest first (admins can pass ?all=1)
router.get('/', async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'admin' && req.query.all === '1'
        ? {}
        : { user: req.user._id };
    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/:id — own order, or any order for admins
router.get('/:id', async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (
      req.user.role !== 'admin' &&
      order.user.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ error: 'Not your order' });
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/orders/:id/cancel — admin-only; unpaid orders only
router.patch('/:id/cancel', requireAdmin, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.status === 'paid') {
      return res
        .status(400)
        .json({ error: 'Paid orders cannot be cancelled here' });
    }
    order.status = 'cancelled';
    await order.save();
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
