const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

const handleResponse = async (response) => {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Request failed');
  }
  return data;
};

export const api = {
  // Auth
  login: async (email, password) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse(res);
  },

  register: async (userData) => {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    return handleResponse(res);
  },


  getMe: async () => {
    const res = await fetch(`${API_URL}/auth/me`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  // Users / Employees
  getEmployees: async () => {
    const res = await fetch(`${API_URL}/users/employees`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  getUsers: async () => {
    const res = await fetch(`${API_URL}/users`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  createUser: async (userData) => {
    const res = await fetch(`${API_URL}/users`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(userData)
    });
    return handleResponse(res);
  },

  updateUser: async (id, userData) => {
    const res = await fetch(`${API_URL}/users/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(userData)
    });
    return handleResponse(res);
  },

  deleteUser: async (id) => {
    const res = await fetch(`${API_URL}/users/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  // Visitors
  getVisitors: async (filters = {}) => {
    const params = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key]) {
        params.append(key, filters[key]);
      }
    });

    const res = await fetch(`${API_URL}/visitors?${params.toString()}`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  registerVisitor: async (visitorData) => {
    const res = await fetch(`${API_URL}/visitors`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(visitorData)
    });
    return handleResponse(res);
  },

  getPublicHosts: async () => {
    const res = await fetch(`${API_URL}/users/public-hosts`, {
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse(res);
  },

  kioskRegisterVisitor: async (visitorData) => {
    const res = await fetch(`${API_URL}/visitors/kiosk-register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(visitorData)
    });
    return handleResponse(res);
  },


  updateVisitorStatus: async (id, status, remarks) => {
    const res = await fetch(`${API_URL}/visitors/${id}/status`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ status, remarks })
    });
    return handleResponse(res);
  },

  checkInVisitor: async (id) => {
    const res = await fetch(`${API_URL}/visitors/${id}/checkin`, {
      method: 'PUT',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  checkOutVisitor: async (id) => {
    const res = await fetch(`${API_URL}/visitors/${id}/checkout`, {
      method: 'PUT',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  cancelVisitor: async (id) => {
    const res = await fetch(`${API_URL}/visitors/${id}/cancel`, {
      method: 'PUT',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  getVisitorActivity: async (id) => {
    const res = await fetch(`${API_URL}/visitors/${id}/activity`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  // Reports
  getDashboardMetrics: async () => {
    const res = await fetch(`${API_URL}/reports/dashboard`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  getStatistics: async (range, startDate = '', endDate = '') => {
    const params = new URLSearchParams({ range });
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const res = await fetch(`${API_URL}/reports/statistics?${params.toString()}`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  getActivityHistory: async () => {
    const res = await fetch(`${API_URL}/reports/activity-history`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  }
};
