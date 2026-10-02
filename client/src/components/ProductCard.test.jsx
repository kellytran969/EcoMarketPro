import { render, screen } from '@testing-library/react';
import { describe, test, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import ProductCard from './ProductCard';

const product = {
  _id: 'abc123',
  name: 'Insulated Steel Bottle, 26 oz',
  slug: 'insulated-steel-bottle-26oz',
  priceCents: 3499,
  rating: 4.9,
  reviewCount: 512,
  ecoBadges: ['BPA-free', 'Lifetime warranty'],
  image: '/images/products/insulated-steel-bottle-26oz.svg',
};

describe('ProductCard', () => {
  test('renders name, price, badges, and detail link', () => {
    render(
      <MemoryRouter>
        <ProductCard product={product} />
      </MemoryRouter>
    );
    expect(screen.getByText('Insulated Steel Bottle, 26 oz')).toBeInTheDocument();
    expect(screen.getByText('$34.99')).toBeInTheDocument();
    expect(screen.getByText('BPA-free')).toBeInTheDocument();
    const links = screen.getAllByRole('link');
    expect(links[0]).toHaveAttribute(
      'href',
      '/products/insulated-steel-bottle-26oz'
    );
  });
});
