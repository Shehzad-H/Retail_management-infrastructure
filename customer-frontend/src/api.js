const base = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/+$/, '');

export const PRODUCTS_URL = `${base}/products`;
export const ORDERS_URL = `${base}/orders`;

export async function request(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.detail || 'Unable to complete the request.');
    error.status = response.status;
    throw error;
  }
  return data;
}
