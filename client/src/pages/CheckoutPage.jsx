import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import api, { formatPrice } from '../api';
import { useCart } from '../context/CartContext';

const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '';

function CheckoutForm({ totals, paymentIntentId, onPaid }) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setError('');
    setProcessing(true);
    try {
      // In stub mode (no publishable key) there is no real card form —
      // simulate the client-side payment step instead.
      if (!publishableKey) {
        await api.post('/checkout/confirm', {
          paymentIntentId,
          simulatePaid: true,
        });
        onPaid();
        return;
      }
      const { error: stripeError } = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
      });
      if (stripeError) {
        setError(stripeError.message || 'Payment failed');
        setProcessing(false);
        return;
      }
      await api.post('/checkout/confirm', { paymentIntentId });
      onPaid();
    } catch (err) {
      setError(
        err.response?.data?.error || 'Payment failed. Please try again.'
      );
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className="error">{error}</div>}
      {publishableKey ? (
        <PaymentElement />
      ) : (
        <div className="notice">
          <strong>Demo mode:</strong> no Stripe publishable key is configured,
          so this checkout simulates the payment step locally. Add{' '}
          <code>VITE_STRIPE_PUBLISHABLE_KEY</code> (a <code>pk_test_</code> key)
          and a matching <code>STRIPE_SECRET_KEY</code> on the server to charge
          real test cards.
        </div>
      )}
      <button
        className="btn"
        type="submit"
        disabled={!stripe || processing}
        style={{ width: '100%', marginTop: '1rem' }}
      >
        {processing
          ? 'Processing…'
          : `Pay ${formatPrice(totals.totalCents)}`}
      </button>
    </form>
  );
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, refresh } = useCart();
  const [intent, setIntent] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (cart.itemCount === 0) {
      setLoading(false);
      return;
    }
    api
      .post('/checkout/payment-intent', {})
      .then((res) => setIntent(res.data))
      .catch((err) =>
        setError(err.response?.data?.error || 'Could not start checkout.')
      )
      .finally(() => setLoading(false));
  }, [cart.itemCount]);

  const handlePaid = async () => {
    await refresh();
    navigate('/orders');
  };

  if (loading) return <div className="container page"><p>Preparing checkout…</p></div>;

  if (cart.itemCount === 0) {
    return (
      <div className="container page">
        <h1>Checkout</h1>
        <p className="muted">Your cart is empty. <Link to="/">Browse products →</Link></p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container page">
        <h1>Checkout</h1>
        <div className="error">{error}</div>
      </div>
    );
  }

  const stripePromise = publishableKey ? loadStripe(publishableKey) : Promise.resolve(null);

  return (
    <div className="container page">
      <h1>Checkout</h1>
      <div className="two-col">
        <div className="stripe-box">
          {intent ? (
            <Elements
              stripe={stripePromise}
              options={publishableKey ? { clientSecret: intent.clientSecret } : {}}
            >
              <CheckoutForm
                totals={intent.totals}
                paymentIntentId={intent.paymentIntentId}
                onPaid={handlePaid}
              />
            </Elements>
          ) : (
            <p>Loading payment form…</p>
          )}
          {publishableKey && (
            <p className="muted" style={{ marginTop: '1rem' }}>
              Test card: <code>4242 4242 4242 4242</code>, any future expiry,
              any CVC.
            </p>
          )}
        </div>
        <div className="summary" style={{ marginLeft: 0 }}>
          <h3 style={{ marginTop: 0 }}>Order summary</h3>
          {cart.items.map(({ product, qty, lineTotalCents }) => (
            <div className="line" key={product._id}>
              <span>{product.name} × {qty}</span>
              <span>{formatPrice(lineTotalCents)}</span>
            </div>
          ))}
          {intent && (
            <>
              <div className="line"><span>Subtotal</span><span>{formatPrice(intent.totals.subtotalCents)}</span></div>
              <div className="line"><span>Shipping</span><span>{formatPrice(intent.totals.shippingCents)}</span></div>
              <div className="line"><span>Tax</span><span>{formatPrice(intent.totals.taxCents)}</span></div>
              <div className="line total"><span>Total</span><span>{formatPrice(intent.totals.totalCents)}</span></div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
