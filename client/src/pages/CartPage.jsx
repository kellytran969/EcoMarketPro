import { Link } from 'react-router-dom';
import api, { formatPrice } from '../api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function CartPage() {
  const { cart, updateQty, removeItem, loading } = useCart();
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="container page">
        <h1>Your cart</h1>
        <p>
          <Link to="/login">Log in</Link> to see your saved cart.
        </p>
      </div>
    );
  }

  if (loading) return <div className="container page"><p>Loading cart…</p></div>;

  if (cart.items.length === 0) {
    return (
      <div className="container page">
        <h1>Your cart</h1>
        <p className="muted">Your cart is empty. <Link to="/">Browse products →</Link></p>
      </div>
    );
  }

  return (
    <div className="container page">
      <h1>Your cart</h1>
      {cart.items.map(({ product, qty, lineTotalCents }) => (
        <div className="cart-row" key={product._id}>
          <img src={product.image || '/favicon.svg'} alt={product.name} />
          <div>
            <Link to={`/products/${product.slug}`}><strong>{product.name}</strong></Link>
            <div className="muted">{formatPrice(product.priceCents)} each</div>
          </div>
          <input
            className="qty-input"
            type="number"
            min={0}
            max={99}
            value={qty}
            onChange={(e) => updateQty(product._id, parseInt(e.target.value, 10) || 0)}
            aria-label={`Quantity of ${product.name}`}
          />
          <strong className="hide-mobile">{formatPrice(lineTotalCents)}</strong>
          <button className="btn-link" onClick={() => removeItem(product._id)}>
            Remove
          </button>
        </div>
      ))}
      <div className="summary">
        <div className="line"><span>Subtotal</span><span>{formatPrice(cart.subtotalCents)}</span></div>
        <div className="line muted"><span>Shipping & tax calculated at checkout</span></div>
        <Link className="btn" to="/checkout" style={{ width: '100%', marginTop: '0.75rem' }}>
          Proceed to checkout
        </Link>
      </div>
    </div>
  );
}
