const env = require('../config/env');

/**
 * Stripe wrapper with a zero-setup "stub mode".
 *
 * Real mode:  STRIPE_SECRET_KEY is a genuine sk_test_/sk_live_ key —
 *             calls go to the real Stripe API.
 * Stub mode:  key is missing or left as the placeholder — PaymentIntents are
 *             simulated in-memory so the API, tests, and local checkout flow
 *             work without any Stripe account.
 */
const isStub =
  !env.stripeSecretKey ||
  env.stripeSecretKey.includes('placeholder') ||
  env.stripeSecretKey.length < 20;

let stripe = null;
if (!isStub) {
  stripe = require('stripe')(env.stripeSecretKey);
}

// In-memory store used only in stub mode
const stubIntents = new Map();
let stubCounter = 0;

async function createPaymentIntent({ amount, currency, metadata }) {
  if (isStub) {
    stubCounter += 1;
    const id = `pi_stub_${Date.now()}_${stubCounter}`;
    const intent = {
      id,
      client_secret: `${id}_secret_stub`,
      amount,
      currency,
      status: 'requires_payment_method',
      metadata: metadata || {},
    };
    stubIntents.set(id, intent);
    return intent;
  }
  return stripe.paymentIntents.create({
    amount,
    currency,
    automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
    metadata: metadata || {},
  });
}

async function retrievePaymentIntent(id) {
  if (isStub) {
    const intent = stubIntents.get(id);
    if (!intent) {
      const err = new Error('No such payment intent');
      err.status = 404;
      throw err;
    }
    return intent;
  }
  return stripe.paymentIntents.retrieve(id);
}

/**
 * Stub-only helper: simulates a customer completing payment on the client.
 * No-op in real mode (payment must be confirmed via Stripe Elements).
 */
async function testConfirmPaymentIntent(id) {
  if (!isStub) {
    throw new Error('testConfirm is only available in stub mode');
  }
  const intent = await retrievePaymentIntent(id);
  intent.status = 'succeeded';
  stubIntents.set(id, intent);
  return intent;
}

module.exports = {
  isStub,
  createPaymentIntent,
  retrievePaymentIntent,
  testConfirmPaymentIntent,
};
