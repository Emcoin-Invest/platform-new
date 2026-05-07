import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import ClientDashboardAPI from '../components/ClientDashboardAPI';
import { api } from '../api/client';

jest.mock('../api/client', () => ({
  api: {
    getPortfolio: jest.fn(),
    getDividends: jest.fn(),
    getStatements: jest.fn(),
    getRequests: jest.fn()
  }
}));

describe('ClientDashboardAPI', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('renders loading state initially', () => {
    // make promises pending
    api.getPortfolio.mockReturnValue(new Promise(() => {}));
    render(<ClientDashboardAPI />);
    expect(screen.getByText(/Loading dashboard...|Loading/)).toBeInTheDocument();
  });

  it('renders dashboard after data load', async () => {
    api.getPortfolio.mockResolvedValue({ portfolios: [{ holdings: [{ id: 'h1', product_id: 'p1', marketValue: 100, quantity: 10, price: 10 }] , totalMV: 1000, totalGL: 100 }]} );
    api.getDividends.mockResolvedValue([]);
    api.getStatements.mockResolvedValue([]);
    api.getRequests.mockResolvedValue([]);
    render(<ClientDashboardAPI />);
    // The header contains "Client Dashboard"
    expect(await screen.findByText(/Client Dashboard/i)).toBeInTheDocument();
  });
});
