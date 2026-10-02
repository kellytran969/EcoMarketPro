const request = require('supertest');
const { createApp } = require('../src/app');
const Product = require('../src/models/Product');
const { products } = require('../src/data/products');
const { register, registerAdmin } = require('./helpers');

const app = createApp();
const api = () => request(app);

beforeEach(async () => {
  await Product.insertMany(products);
});

describe('products', () => {
  test('lists products with pagination metadata', async () => {
    const res = await api().get('/api/products?limit=5');
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(5);
    expect(res.body.total).toBe(24);
    expect(res.body.totalPages).toBe(5);
    expect(res.body.categories).toContain('reusable');
  });

  test('filters by category', async () => {
    const res = await api().get('/api/products?category=grocery&limit=50');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(6);
    expect(res.body.items.every((p) => p.category === 'grocery')).toBe(true);
  });

  test('searches by text', async () => {
    const res = await api().get('/api/products?q=bamboo');
    expect(res.status).toBe(200);
    expect(res.body.total).toBeGreaterThan(0);
    expect(
      res.body.items.every((p) =>
        `${p.name} ${p.description}`.toLowerCase().includes('bamboo')
      )
    ).toBe(true);
  });

  test('sorts by price ascending', async () => {
    const res = await api().get('/api/products?sort=price_asc&limit=24');
    const prices = res.body.items.map((p) => p.priceCents);
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);
  });

  test('rejects invalid sort/category', async () => {
    const res = await api().get('/api/products?sort=nope');
    expect(res.status).toBe(400);
    const res2 = await api().get('/api/products?category=nope');
    expect(res2.status).toBe(400);
  });

  test('gets one product by slug', async () => {
    const res = await api().get('/api/products/organic-quinoa-2lb');
    expect(res.status).toBe(200);
    expect(res.body.product.slug).toBe('organic-quinoa-2lb');
    expect(res.body.product.price).toBeCloseTo(8.99);
  });

  test('404s on unknown slug', async () => {
    const res = await api().get('/api/products/no-such-product');
    expect(res.status).toBe(404);
  });

  test('admin can create a product', async () => {
    const { token } = await registerAdmin();
    const res = await api()
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Test Soap',
        slug: 'test-soap',
        description: 'A test soap',
        priceCents: 500,
        category: 'personal-care',
        stock: 10,
      });
    expect(res.status).toBe(201);
    expect(res.body.product.slug).toBe('test-soap');
  });

  test('non-admin cannot create a product', async () => {
    const reg = await register(api());
    const res = await api()
      .post('/api/products')
      .set('Authorization', `Bearer ${reg.body.token}`)
      .send({
        name: 'Test Soap',
        slug: 'test-soap',
        description: 'A test soap',
        priceCents: 500,
        category: 'personal-care',
        stock: 10,
      });
    expect(res.status).toBe(403);
  });

  test('admin update + soft delete', async () => {
    const { token } = await registerAdmin();
    const product = await Product.findOne({ slug: 'organic-quinoa-2lb' });
    const upd = await api()
      .put(`/api/products/${product._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ stock: 42 });
    expect(upd.status).toBe(200);
    expect(upd.body.product.stock).toBe(42);

    const del = await api()
      .delete(`/api/products/${product._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(200);
    const gone = await api().get('/api/products/organic-quinoa-2lb');
    expect(gone.status).toBe(404);
  });
});
