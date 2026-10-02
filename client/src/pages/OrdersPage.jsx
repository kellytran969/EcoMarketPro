import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { formatPrice } from '../api';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/orders')
      .then((res) => setOrders(res.data.orders))
      .catch(() => setError('Could not load orders.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="container page"><p>Loading orders…</p></div>;

  return (
    <div className="container page">
      <h1>Order history</h1>
      {error && <div className="error">{error}</div>}
      {orders.length === 0 && !error ? (
        <p className="muted">
          No orders yet. <Link to="/">Start shopping →</Link>
        </p>
      ) : (
        orders.map((order) => (
          <div className="order-card" key={order._id}>
            <div className="order-head">
              <div>
                <strong>Order #{order._id.slice(-8).toUpperCase()}</strong>
                <div className="muted">
                  {new Date(order.createdAt).toLocaleString()}
                </div>
              </div>
              <span className={`status ${order.status}`}>{order.status}</span>
            </div>
            {order.items.map((item, i) => (
              <div className="line" key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <span>
                  {item.name} × {item.qty}
                </span>
                <span>{formatPrice(item.priceCents * item.qty)}</span>
              </div>
            ))}
            <div className="line total" style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '0.6rem', marginTop: '0.6rem', fontWeight: 700 }}>
              <span>Total</span>
              <span>{formatPrice(order.totalCents)}</span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
