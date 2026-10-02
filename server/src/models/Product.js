const mongoose = require('mongoose');

const CATEGORIES = ['grocery', 'reusable', 'home', 'personal-care'];

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: true, maxlength: 2000 },
    priceCents: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, enum: CATEGORIES },
    tags: [{ type: String, trim: true }],
    stock: { type: Number, required: true, min: 0, default: 0 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewCount: { type: Number, min: 0, default: 0 },
    image: { type: String, default: '' },
    // Eco attributes shown as badges on the storefront
    ecoBadges: [{ type: String, trim: true }],
    co2SavedGrams: { type: Number, min: 0, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', tags: 'text' });

productSchema.virtual('price').get(function price() {
  return this.priceCents / 100;
});

productSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);
module.exports.CATEGORIES = CATEGORIES;
