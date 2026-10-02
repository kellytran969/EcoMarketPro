const request = require('supertest');
const { createApp } = require('../src/app');
const Product = require('../src/models/Product');
const Order = require('../src/models/Order');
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
  await api()
    .post('/api/cart/items')
    .set('Authorization', `Bearer ${token}`)
    .send({ productId, qty: 2 });
});

describe('checkout + orders', () => {
  test('creates a payment intent for the cart', async () => {
    const res = await api()
      .post('/api/checkout/payment-intent')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(res.status).toBe(200);
    expect(res.body.clientSecret).toBeTruthy();
    expect(res.body.paymentIntentId).toBeTruthy();
    // 2 × $8.99 + $4.99 shipping + 8% tax on subtotal
    expect(res.body.totals.subtotalCents).toBe(1798);
    expect(res.body.totals.shippingCents).toBe(499);
    expect(res.body.totals.taxCents).toBe(Math.round(1798 * 0.08));
    expect(res.body.totals.totalCents).toBe(
      res.body.totals.subtotalCents +
        res.body.totals.shippingCents +
        res.body.totals.taxCents
    );
  });

  test('rejects payment intent for an empty cart', async () => {
    await api().delete('/api/cart').set('Authorization', `Bearer ${token}`);
    const res = await api()
      .post('/api/checkout/payment-intent')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(res.status).toBe(400);
  });

  test('confirm turns a paid intent into an order and clears the cart', async () => {
    const pi = await api()
      .post('/api/checkout/payment-intent')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    const res = await api()
      .post('/api/checkout/confirm')
      .set('Authorization', `Bearer ${token}`)
      .send({ paymentIntentId: pi.body.paymentIntentId, simulatePaid: true });
    expect(res.status).toBe(201);
    expect(res.body.order.status).toBe('paid');
    expect(res.body.order.items).toHaveLength(1);
    expect(res.body.order.items[0].name).toBe('Organic Quinoa, 2 lb Bag');
    expect(res.body.order.totalCents).toBe(pi.body.totals.totalCents);

    // Cart cleared
    const cart = await api()
      .get('/api/cart')
      .set('Authorization', `Bearer ${token}`);
    expect(cart.body.cart.itemCount).toBe(0);

    // Stock decremented
    const product = await Product.findById(productId);
    expect(product.stock).toBe(118);

    // Order persisted
    const orders = await Order.find({});
    expect(orders).toHaveLength(1);
  });

  test('confirm is idempotent per payment intent', async () => {
    const pi = await api()
      .post('/api/checkout/payment-intent')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    const payload = {
      paymentIntentId: pi.body.paymentIntentId,
      simulatePaid: true,
    };
    const first = await api()
      .post('/api/checkout/confirm')
      .set('Authorization', `Bearer ${token}`)
      .send(payload);
    const second = await api()
      .post('/api/checkout/confirm')
      .set('Authorization', `Bearer ${token}`)
      .send(payload);
    expect(first.status).toBe(201);
    expect(second.body.alreadyCreated).toBe(true);
    expect(await Order.countDocuments()).toBe(1);
  });

  test('confirm fails when payment is not completed', async () => {
    const pi = await api()
      .post('/api/checkout/payment-intent')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    const res = await api()
      .post('/api/checkout/confirm')
      .set('Authorization', `Bearer ${token}`)
      .send({ paymentIntentId: pi.body.paymentIntentId });
    expect(res.status).toBe(402);
  });

  test('user can list and view their orders; others cannot', async () => {
    const pi = await api()
      .post('/api/checkout/payment-intent')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    const confirmed = await api()
      .post('/api/checkout/confirm')
      .set('Authorization', `Bearer ${token}`)
      .send({ paymentIntentId: pi.body.paymentIntentId, simulatePaid: true });
    const orderId = confirmed.body.order._id;

    const list = await api()
      .get('/api/orders')
      .set('Authorization', `Bearer ${token}`);
    expect(list.body.orders).toHaveLength(1);

    const one = await api()
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(one.status).toBe(200);

    const other = await register(api(), { email: 'other@example.com' });
    const forbidden = await api()
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${other.body.token}`);
    expect(forbidden.status).toBe(403);

    const otherList = await api()
      .get('/api/orders')
      .set('Authorization', `Bearer ${other.body.token}`);
    expect(otherList.body.orders).toHaveLength(0);
  });
});
