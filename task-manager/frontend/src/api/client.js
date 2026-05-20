const BASE = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const t = getToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }

  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.errors = data.errors;
    throw err;
  }
  return data;
}

export const api = {
  // Auth
  signup: (body) => request('/auth/signup', { method: 'POST', body, auth: false }),
  login: (body) => request('/auth/login', { method: 'POST', body, auth: false }),
  me: () => request('/auth/me'),

  // Users
  listUsers: (q = '') => request(`/users${q ? `?q=${encodeURIComponent(q)}` : ''}`),

  // Projects
  listProjects: () => request('/projects'),
  createProject: (body) => request('/projects', { method: 'POST', body }),
  getProject: (id) => request(`/projects/${id}`),
  updateProject: (id, body) => request(`/projects/${id}`, { method: 'PATCH', body }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),
  addMember: (id, body) =>
    request(`/projects/${id}/members`, { method: 'POST', body }),
  removeMember: (id, userId) =>
    request(`/projects/${id}/members/${userId}`, { method: 'DELETE' }),

  // Tasks
  listProjectTasks: (projectId, query = {}) => {
    const qs = new URLSearchParams(query).toString();
    return request(`/projects/${projectId}/tasks${qs ? `?${qs}` : ''}`);
  },
  createTask: (projectId, body) =>
    request(`/projects/${projectId}/tasks`, { method: 'POST', body }),
  updateTask: (id, body) => request(`/tasks/${id}`, { method: 'PATCH', body }),
  deleteTask: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
  myTasks: () => request('/tasks/mine'),
  dashboard: () => request('/tasks/dashboard'),
};
