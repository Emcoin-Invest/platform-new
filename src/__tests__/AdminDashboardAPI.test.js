import React from 'react';
import { render, screen } from '@testing-library/react';
import AdminDashboardAPI from '../components/AdminDashboardAPI';
import { api } from '../api/client';

jest.mock('../api/client', () => ({
  api: {
    getAdminClients: jest.fn()
  }
}));

describe('AdminDashboardAPI', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('shows loading state initially', () => {
    // Simulate pending promise by not resolving
    api.getAdminClients.mockReturnValue(new Promise(() => {}));
    render(<AdminDashboardAPI appState={{}} />);
    expect(screen.getByText(/Loading admin dashboard.../i)).toBeInTheDocument();
  });

  it('renders data after load', async () => {
    api.getAdminClients.mockResolvedValue([
      { id: 'c1', client_code: 'AE-001', total_mv: 100000, total_gl: 5000 },
      { id: 'c2', client_code: 'AE-002', total_mv: 50000, total_gl: -2000 }
    ]);
    render(<AdminDashboardAPI appState={{}} />);
    // Expect the Admin Dashboard section to render some element like Total AUM label
    expect(await screen.findByText(/Total AUM|Total Clients/i)).toBeInTheDocument();
  });
});
