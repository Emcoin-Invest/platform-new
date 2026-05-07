import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import ClientHoldingsAPI from '../components/ClientHoldingsAPI';
import { api } from '../api/client';

jest.mock('../api/client', () => ({
  api: {
    getPortfolio: jest.fn()
  }
}));

describe('ClientHoldingsAPI', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('loads holdings and renders table', async () => {
    api.getPortfolio.mockResolvedValue({ portfolios: [{ holdings: [{ id: 'h1', product_id: 'p1', quantity: 5, price: 10, marketValue: 50, average_cost: 8 }] }] });
    render(<ClientHoldingsAPI />);
    expect(await screen.findByText(/Holdings/i)).toBeInTheDocument();
  });
});
