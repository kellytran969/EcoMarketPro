const express = require('express');
const { body, query } = require('express-validator');
const ProductModule = require('../models/Product');
const Product = ProductModule;
const { CATEGORIES } = ProductModule;
const { handleValidation } = require('../middleware/validate');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { priceCents: 1 },
  price_desc: { priceCents: -1 },
  rating: { rating: -1, reviewCount: -1 },
  popular: { reviewCount: -1 },
};

// GET /api/products?q=&category=&sort=&page=&limit=
router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('category').optional().isIn(CATEGORIES),
    query('sort').optional().isIn(Object.keys(SORTS)),
    query('minPrice').optional().isFloat({ min: 0 }).toFloat(),
    query('maxPrice').optional().isFloat({ min: 0 }).toFloat(),
  ],
  handleValidation,
  async (req, res, next) => {
    try {
      const page = req.query.page || 1;
      const limit = req.query.limit || 12;
      const filter = { isActive: true };

      if (req.query.category) filter.category = req.query.category;
      if (req.query.q) filter.$text = { $search: req.query.q };
      if (req.query.minPrice != null || req.query.maxPrice != null) {
        filter.priceCents = {};
        if (req.query.minPrice != null)
          filter.priceCents.$gte = Math.round(req.query.minPrice * 100);
        if (req.query.maxPrice != null)
          filter.priceCents.$lte = Math.round(req.query.maxPrice * 100);
      }

      const sort = SORTS[req.query.sort || 'newest'];
      const [items, total] = await Promise.all([
        Product.find(filter)
          .sort(sort)
          .skip((page - 1) * limit)
          .limit(limit),
        Product.countDocuments(filter),
      ]);

      res.json({
        items,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        categories: CATEGORIES,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/products/:slug
router.get('/:slug', async (req, res, next) => {
  try {
    const product = await Product.findOne({
      slug: req.params.slug,
      isActive: true,
    });
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

const productRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('slug')
    .trim()
    .notEmpty()
    .withMessage('Slug is required')
    .matches(/^[a-z0-9-]+$/)
    .withMessage('Slug may only contain lowercase letters, numbers, hyphens'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('priceCents').isInt({ min: 0 }).withMessage('priceCents must be >= 0'),
  body('category').isIn(CATEGORIES).withMessage('Invalid category'),
  body('stock').optional().isInt({ min: 0 }),
  body('tags').optional().isArray(),
  body('ecoBadges').optional().isArray(),
  body('image').optional().isString(),
];

// Admin: create
router.post(
  '/',
  authenticate,
  requireAdmin,
  productRules,
  handleValidation,
  async (req, res, next) => {
    try {
      const product = await Product.create(req.body);
      res.status(201).json({ product });
    } catch (err) {
      next(err);
    }
  }
);

// Admin: update
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  productRules.map((r) => r.optional()),
  handleValidation,
  async (req, res, next) => {
    try {
      const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
      if (!product) return res.status(404).json({ error: 'Product not found' });
      res.json({ product });
    } catch (err) {
      next(err);
    }
  }
);

// Admin: delete (soft — keeps order history intact)
router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
