const TOKEN_STORAGE_KEY = 'campuscare_auth_token';

export function getStoredToken() {
  return sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.details = data?.details || null;
    throw error;
  }

  return data;
}

export const authApi = {
  async login({ email, password, role }) {
    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, role }),
    });
    if (res?.data?.token) {
      setStoredToken(res.data.token);
    }
    return res.data;
  },
  async logout() {
    try {
      await request('/auth/logout', { method: 'POST' });
    } finally {
      setStoredToken(null);
    }
  },
  async getCurrentUser() {
    const res = await request('/auth/me');
    return res.data.user;
  },
};

export const complaintsApi = {
  async create(payload) {
    const res = await request('/complaints', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data.complaint;
  },
  async list(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== 'ALL') {
        params.append(key, value);
      }
    });
    const qs = params.toString();
    const res = await request(`/complaints${qs ? `?${qs}` : ''}`);
    return res.data.complaints;
  },
  async getById(id) {
    const res = await request(`/complaints/${encodeURIComponent(id)}`);
    return res.data.complaint;
  },
  async updateStatus(id, { status, remarks }) {
    const res = await request(`/complaints/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, remarks }),
    });
    return res.data.complaint;
  },
};

export const statsApi = {
  async getDashboardStats() {
    const res = await request('/stats/dashboard');
    return res.data.stats;
  },
};
