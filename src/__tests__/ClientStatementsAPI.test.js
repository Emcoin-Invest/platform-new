import React from 'react';
import { render, screen } from '@testing-library/react';
import ClientStatementsAPI from '../components/ClientStatementsAPI';
import { api } from '../api/client';

jest.mock('../api/client', () => ({
  api: {
    getStatements: jest.fn()
  }
}));

describe('ClientStatementsAPI', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('shows loading state initially', () => {
    api.getStatements.mockReturnValue(new Promise(() => {}));
    render(<ClientStatementsAPI />);
    expect(screen.getByText(/Loading Statements/i)).toBeInTheDocument();
  });

  it('renders statements after load', async () => {
    api.getStatements.mockResolvedValue([
      { id: 's1', title: 'Q1 2025', statement_date: '2025-03-31', file_url: '#' },
    ]);
    render(<ClientStatementsAPI />);
    expect(await screen.findByText(/Statements/i)).toBeInTheDocument();
  });

  it('shows error state on fetch failure', async () => {
    api.getStatements.mockRejectedValue(new Error('boom'));
    render(<ClientStatementsAPI />);
    expect(await screen.findByText(/Error:|boom/i)).toBeInTheDocument();
  });
});
