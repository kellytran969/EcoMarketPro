import { useEffect, useState } from 'react';
import api from '../api';
import ProductCard from '../components/ProductCard';

const CATEGORIES = [
  { value: '', label: 'All categories' },
  { value: 'grocery', label: 'Grocery' },
  { value: 'reusable', label: 'Reusable' },
  { value: 'home', label: 'Home' },
  { value: 'personal-care', label: 'Personal care' },
];

const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'popular', label: 'Most popular' },
  { value: 'rating', label: 'Top rated' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
];

export default function HomePage() {
  const [data, setData] = useState({ items: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get('/products', { params: { q, category, sort, page, limit: 12 } })
      .then((res) => setData(res.data))
      .catch(() => setError('Could not load products. Is the API running?'))
      .finally(() => setLoading(false));
  }, [q, category, sort, page]);

  const onSearch = (v) => {
    setQ(v);
    setPage(1);
  };

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Shop sustainably 🌱</h1>
          <p>
            Organic groceries, reusable essentials, and low-waste home goods —
            every product shows its eco impact before you buy.
          </p>
        </div>
      </section>
      <div className="container page" style={{ paddingTop: 0 }}>
        <div className="toolbar">
          <input
            className="input"
            type="search"
            placeholder="Search products…"
            value={q}
            onChange={(e) => onSearch(e.target.value)}
            aria-label="Search products"
          />
          <select
            className="select"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort products"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <span className="muted">{data.total} products</span>
        </div>

        {error && <div className="error">{error}</div>}
        {loading ? (
          <p>Loading products…</p>
        ) : data.items.length === 0 ? (
          <p className="muted">No products match your filters.</p>
        ) : (
          <>
            <div className="grid">
              {data.items.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
            {data.totalPages > 1 && (
              <div className="pagination">
                <button
                  className="btn btn-secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  ← Prev
                </button>
                <span>
                  Page {page} of {data.totalPages}
                </span>
                <button
                  className="btn btn-secondary"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
