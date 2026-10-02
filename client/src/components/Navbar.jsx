import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="EcoMarket Pro logo" />
          EcoMarket Pro
        </Link>
        <nav className="nav-links">
          <Link to="/">Shop</Link>
          <Link to="/cart">
            Cart
            {cart.itemCount > 0 && (
              <span className="cart-badge">{cart.itemCount}</span>
            )}
          </Link>
          {user ? (
            <>
              <Link to="/orders">Orders</Link>
              <span className="muted">Hi, {user.name.split(' ')[0]}</span>
              <button className="btn-link" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Log in</Link>
              <Link to="/register">Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
