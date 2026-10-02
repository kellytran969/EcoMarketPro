import { Link } from 'react-router-dom';
import { formatPrice } from '../api';

export function Stars({ rating }) {
  const full = Math.round(rating);
  return (
    <span className="rating" aria-label={`Rated ${rating} out of 5`}>
      {'★'.repeat(full)}
      {'☆'.repeat(5 - full)}
    </span>
  );
}

export default function ProductCard({ product }) {
  return (
    <article className="card" data-testid="product-card">
      <Link to={`/products/${product.slug}`}>
        <img
          src={product.image || '/favicon.svg'}
          alt={product.name}
          loading="lazy"
        />
      </Link>
      <div className="card-body">
        <div className="badges">
          {(product.ecoBadges || []).slice(0, 2).map((b) => (
            <span key={b} className="badge">
              {b}
            </span>
          ))}
        </div>
        <h3>
          <Link to={`/products/${product.slug}`}>{product.name}</Link>
        </h3>
        <div>
          <Stars rating={product.rating} />{' '}
          <span className="muted">({product.reviewCount})</span>
        </div>
        <div className="price-row">
          <span className="price">{formatPrice(product.priceCents)}</span>
          <Link className="btn btn-secondary" to={`/products/${product.slug}`}>
            View
          </Link>
        </div>
      </div>
    </article>
  );
}
