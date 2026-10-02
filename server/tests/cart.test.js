const request = require('supertest');
const { createApp } = require('../src/app');
const Product = require('../src/models/Product');
const { products } = require('../src/data/products');
const { register } = require('./helpers');

const app = createApp();
const api = () => request(app);

let token;
let productId;

beforeEach(async () => {
  await Product.insertMany(products);
  const reg = await register(api());
  token = reg.body.token;
  productId = (await Product.findOne({ slug: 'organic-quinoa-2lb' }))._id.toString();
});

const auth = (req) => req.set('Authorization', `Bearer ${token}`);

describe('cart', () => {
  test('starts empty', async () => {
    const res = await auth(api().get('/api/cart'));
    expect(res.status).toBe(200);
    expect(res.body.cart.items).toHaveLength(0);
    expect(res.body.cart.subtotalCents).toBe(0);
  });

  test('adds an item and computes totals', async () => {
    const res = await auth(
      api().post('/api/cart/items').send({ productId, qty: 2 })
    );
    expect(res.status).toBe(201);
    expect(res.body.cart.itemCount).toBe(2);
    expect(res.body.cart.subtotalCents).toBe(899 * 2);
  });

  test('adding the same product increments quantity', async () => {
    await auth(api().post('/api/cart/items').send({ productId, qty: 1 }));
    const res = await auth(api().post('/api/cart/items').send({ productId, qty: 3 }));
    expect(res.body.cart.items[0].qty).toBe(4);
  });

  test('updates quantity', async () => {
    await auth(api().post('/api/cart/items').send({ productId, qty: 1 }));
    const res = await auth(
      api().put(`/api/cart/items/${productId}`).send({ qty: 5 })
    );
    expect(res.status).toBe(200);
    expect(res.body.cart.items[0].qty).toBe(5);
  });

  test('setting qty to 0 removes the item', async () => {
    await auth(api().post('/api/cart/items').send({ productId, qty: 1 }));
    const res = await auth(
      api().put(`/api/cart/items/${productId}`).send({ qty: 0 })
    );
    expect(res.body.cart.items).toHaveLength(0);
  });

  test('deletes an item', async () => {
    await auth(api().post('/api/cart/items').send({ productId, qty: 1 }));
    const res = await auth(api().delete(`/api/cart/items/${productId}`));
    expect(res.body.cart.items).toHaveLength(0);
  });

  test('clears the cart', async () => {
    await auth(api().post('/api/cart/items').send({ productId, qty: 2 }));
    const res = await auth(api().delete('/api/cart'));
    expect(res.body.cart.itemCount).toBe(0);
  });

  test('404s on unknown product', async () => {
    const res = await auth(
      api()
        .post('/api/cart/items')
        .send({ productId: '000000000000000000000000', qty: 1 })
    );
    expect(res.status).toBe(404);
  });

  test('requires auth', async () => {
    const res = await api().get('/api/cart');
    expect(res.status).toBe(401);
  });

  test('carts are per-user', async () => {
    await auth(api().post('/api/cart/items').send({ productId, qty: 2 }));
    const other = await register(api(), { email: 'other@example.com' });
    const res = await api()
      .get('/api/cart')
      .set('Authorization', `Bearer ${other.body.token}`);
    expect(res.body.cart.itemCount).toBe(0);
  });
});
