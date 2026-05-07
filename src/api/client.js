const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000/api';

class ApiClient {
  constructor() {
    this.accessToken = typeof localStorage !== 'undefined' ? localStorage.getItem('accessToken') : null;
    this.refreshToken = typeof localStorage !== 'undefined' ? localStorage.getItem('refreshToken') : null;
  }

  async request(endpoint, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers
    });

    // Token expired - try refresh
    if (response.status === 401 && this.refreshToken) {
      const refreshed = await this.refresh();
      if (refreshed) {
        headers['Authorization'] = `Bearer ${this.accessToken}`;
        const retryResponse = await fetch(`${API_BASE_URL}${endpoint}`, {
          ...options,
          headers
        });
        return retryResponse.json();
      }
    }

    return response.json();
  }

  async refresh() {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: this.refreshToken })
      });

      if (response.ok) {
        const data = await response.json();
        this.accessToken = data.accessToken;
        this.refreshToken = data.refreshToken;
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('accessToken', this.accessToken);
          localStorage.setItem('refreshToken', this.refreshToken);
        }
        return true;
      }
    } catch (error) {
      console.error('Refresh failed:', error);
    }

    // Refresh failed - logout
    this.clearTokens();
    window.location.href = '/login';
    return false;
  }

  clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    }
  }

  // Auth endpoints
  async login(email, password) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await response.json();
    if (data.accessToken) {
      this.accessToken = data.accessToken;
      this.refreshToken = data.refreshToken;
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('accessToken', this.accessToken);
        localStorage.setItem('refreshToken', this.refreshToken);
        localStorage.setItem('user', JSON.stringify(data.user));
      }
    }
    return data;
  }

  logout() {
    this.clearTokens();
  }

  // Client endpoints
  async getProducts() { return this.request('/products'); }
  async getPortfolio() { return this.request('/portfolios/me'); }
  async getStatements() { return this.request('/statements/me'); }
  async getDividends() { return this.request('/dividends/me'); }
  async getRequests() { return this.request('/requests/me'); }
  async createRequest(requestData) { return this.request('/requests', { method: 'POST', body: JSON.stringify(requestData) }); }
  
  // Admin endpoints
  async getAdminClients() { return this.request('/admin/clients'); }
}

export const api = new ApiClient();
export default api;
