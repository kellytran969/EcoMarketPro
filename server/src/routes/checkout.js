const express = require('express');
const { body } = require('express-validator');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const { authenticate } = require('../middleware/auth');
const { checkoutLimiter } = require('../middleware/rateLimit');
const { handleValidation } = require('../middleware/validate');
const payments = require('../services/payments');
const env = require('../config/env');

const router = express.Router();
router.use(authenticate, checkoutLimiter);

// Flat demo shipping + 8% tax. In production these would come from
// shipping zones / tax providers.
const FLAT_SHIPPING_CENTS = 499;
const TAX_RATE = 0.08;

async function totalsFor(userId) {
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (!cart || cart.items.length === 0) return null;
  const lines = cart.items
    .filter((i) => i.product && i.product.isActive)
    .map((i) => ({
      product: i.product,
      qty: i.qty,
      lineTotalCents: i.product.priceCents * i.qty,
    }));
  if (lines.length === 0) return null;
  const subtotalCents = lines.reduce((s, l) => s + l.lineTotalCents, 0);
  const shippingCents = FLAT_SHIPPING_CENTS;
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  return {
    lines,
    subtotalCents,
    shippingCents,
    taxCents,
    totalCents: subtotalCents + shippingCents + taxCents,
  };
}

// POST /api/checkout/payment-intent — price the cart, create a PaymentIntent
router.post(
  '/payment-intent',
  [body('shippingAddress').optional().isObject()],
  handleValidation,
  async (req, res, next) => {
    try {
      const totals = await totalsFor(req.user._id);
      if (!totals) {
        return res.status(400).json({ error: 'Cart is empty' });
      }
      const intent = await payments.createPaymentIntent({
        amount: totals.totalCents,
        currency: env.stripeCurrency,
        metadata: { userId: req.user._id.toString() },
      });
      res.json({
        clientSecret: intent.client_secret,
        paymentIntentId: intent.id,
        stub: payments.isStub,
        totals: {
          subtotalCents: totals.subtotalCents,
          shippingCents: totals.shippingCents,
          taxCents: totals.taxCents,
          totalCents: totals.totalCents,
          currency: env.stripeCurrency,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/checkout/confirm { paymentIntentId, shippingAddress? }
// Verifies the PaymentIntent succeeded, then snapshots the cart into an Order.
router.post(
  '/confirm',
  [
    body('paymentIntentId').notEmpty().withMessage('paymentIntentId required'),
    body('shippingAddress').optional().isObject(),
    // Stub mode only: lets tests/demo simulate the client-side payment step
    body('simulatePaid').optional().isBoolean(),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const { paymentIntentId, shippingAddress } = req.body;

      let intent = await payments.retrievePaymentIntent(paymentIntentId);
      if (payments.isStub && req.body.simulatePaid === true) {
        intent = await payments.testConfirmPaymentIntent(paymentIntentId);
      }
      if (intent.status !== 'succeeded') {
        return res
          .status(402)
          .json({ error: 'Payment not completed', status: intent.status });
      }

      // Idempotency: don't double-create an order for the same intent
      const existing = await Order.findOne({ paymentIntentId });
      if (existing) {
        return res.json({ order: existing, alreadyCreated: true });
      }

      const totals = await totalsFor(req.user._id);
      if (!totals) {
        return res.status(400).json({ error: 'Cart is empty' });
      }

      const order = await Order.create({
        user: req.user._id,
        items: totals.lines.map((l) => ({
          product: l.product._id,
          name: l.product.name,
          priceCents: l.product.priceCents,
          qty: l.qty,
          image: l.product.image,
        })),
        subtotalCents: totals.subtotalCents,
        shippingCents: totals.shippingCents,
        taxCents: totals.taxCents,
        totalCents: totals.totalCents,
        currency: env.stripeCurrency,
        status: 'paid',
        paymentIntentId,
        shippingAddress,
      });

      // Decrement stock, then clear the cart
      await Promise.all(
        totals.lines.map((l) =>
          l.product.constructor
            .findByIdAndUpdate(l.product._id, {
              $inc: { stock: -l.qty },
            })
            .exec()
        )
      );
      await Cart.findOneAndUpdate(
        { user: req.user._id },
        { $set: { items: [] } }
      );

      res.status(201).json({ order });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
