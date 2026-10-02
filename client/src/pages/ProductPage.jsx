import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api, { formatPrice } from '../api';
import { Stars } from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function ProductPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api
      .get(`/products/${slug}`)
      .then((res) => setProduct(res.data.product))
      .catch(() => setError('Product not found.'));
  }, [slug]);

  const handleAdd = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await addItem(product._id, qty);
      setNotice('Added to cart!');
      setTimeout(() => setNotice(''), 2500);
    } catch {
      setError('Could not add to cart.');
    }
  };

  if (error) return <div className="container page"><div className="error">{error}</div></div>;
  if (!product) return <div className="container page"><p>Loading…</p></div>;

  return (
    <div className="container page">
      <div className="detail">
        <img src={product.image || '/favicon.svg'} alt={product.name} />
        <div>
          <div className="badges">
            {(product.ecoBadges || []).map((b) => (
              <span key={b} className="badge">{b}</span>
            ))}
          </div>
          <h1>{product.name}</h1>
          <div>
            <Stars rating={product.rating} />{' '}
            <span className="muted">
              {product.rating.toFixed(1)} · {product.reviewCount} reviews
            </span>
          </div>
          <p className="price" style={{ fontSize: '1.6rem' }}>
            {formatPrice(product.priceCents)}
          </p>
          <p>{product.description}</p>
          <div className="eco-facts">
            <strong>🌍 Eco impact</strong>
            <p className="muted" style={{ margin: '0.4rem 0 0' }}>
              Choosing this over a conventional alternative saves an estimated{' '}
              <strong>{(product.co2SavedGrams / 1000).toFixed(1)} kg CO₂e</strong>{' '}
              over its lifetime.
            </p>
          </div>
          <p className="muted">
            {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
          </p>
          {notice && <div className="notice">{notice}</div>}
          <div className="qty-row">
            <input
              className="input"
              type="number"
              min={1}
              max={99}
              value={qty}
              onChange={(e) => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
              aria-label="Quantity"
            />
            <button className="btn" onClick={handleAdd} disabled={product.stock === 0}>
              Add to cart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
