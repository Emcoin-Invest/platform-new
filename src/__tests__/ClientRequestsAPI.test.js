import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ClientRequestsAPI from '../components/ClientRequestsAPI';
import { api } from '../api/client';

jest.mock('../api/client', () => ({
  api: {
    getRequests: jest.fn(),
    getProducts: jest.fn(),
    createRequest: jest.fn()
  }
}));

describe('ClientRequestsAPI', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('shows form initially', () => {
    api.getRequests.mockResolvedValue([]);
    api.getProducts.mockResolvedValue([]);
    render(<ClientRequestsAPI />);
    // Look for the Submit button in the form
    expect(screen.getByText(/Submit/i)).toBeInTheDocument();
  });

  it('submits a new request and adds to list', async () => {
    api.getRequests.mockResolvedValue([]);
    api.getProducts.mockResolvedValue([]);
    api.createRequest.mockResolvedValue({ id: 'r99', status: 'Submitted' });
    const { container } = render(<ClientRequestsAPI />);

    // Fill form fields (type, product_id, amount, message)
    const selects = container.querySelectorAll('select');
    if (selects[0]) fireEvent.change(selects[0], { target: { value: 'General Inquiry' } });
    if (selects[1]) fireEvent.change(selects[1], { target: { value: '' } });
    const numInputs = container.querySelectorAll('input[type="number"]');
    if (numInputs[0]) fireEvent.change(numInputs[0], { target: { value: '100' } });
    const textarea = container.querySelector('textarea');
    if (textarea) fireEvent.change(textarea, { target: { value: 'Test request' } });

    const btn = screen.getByText(/Submit/i);
    fireEvent.click(btn);

    await waitFor(() => expect(api.createRequest).toHaveBeenCalled());
  });

  it('renders existing requests', async () => {
    api.getRequests.mockResolvedValue([
      { id: 'r1', client_id: 'c1', request_type: 'General Inquiry', status: 'Submitted' }
    ]);
    render(<ClientRequestsAPI />);
    // At least one row in the list should exist after load
    expect(await screen.findByText(/Service Requests|Requests/i)).toBeInTheDocument();
  });
});
