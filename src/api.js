
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export async function api(path, method = 'GET', body) {
  const token = localStorage.getItem('token');

  const endpoint = `${API_URL}/api${path.startsWith('/') ? path : '/' + path}`;

  const r = await fetch(endpoint, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {})
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await r.json().catch(() => ({}));

  if (!r.ok) {
    throw new Error(data.error || 'Something went wrong');
  }

  return data;
}
