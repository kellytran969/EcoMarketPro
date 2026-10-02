export default function Footer() {
  return (
    <footer>
      <div className="container">
        <div>
          <strong>EcoMarket Pro</strong>
          <p className="muted" style={{ color: '#a9c4ae', margin: '0.25rem 0 0' }}>
            Sustainable shopping, one cart at a time.
          </p>
        </div>
        <div>
          <p style={{ margin: 0 }}>
            Demo storefront — payments run in{' '}
            <a
              href="https://stripe.com/docs/testing"
              target="_blank"
              rel="noreferrer"
            >
              Stripe test mode
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
