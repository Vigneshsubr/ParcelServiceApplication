import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';

const AUTH_STORAGE_KEY = 'ammu_mobile_auth';
const API_URL_STORAGE_KEY = 'ammu_mobile_api_url';

function extractHost(candidate) {
  if (!candidate || typeof candidate !== 'string') return '';
  const withoutScheme = candidate.replace(/^[a-zA-Z0-9+.-]+:\/\//, '');
  const hostPort = withoutScheme.split('/')[0] || '';
  return hostPort.split(':')[0] || '';
}

function detectDefaultApiBase() {
  const candidates = [
    Constants?.expoConfig?.hostUri,
    Constants?.expoGoConfig?.debuggerHost,
    Constants?.manifest2?.extra?.expoGo?.debuggerHost,
    Constants?.linkingUri,
    NativeModules?.SourceCode?.scriptURL,
  ];
  for (const raw of candidates) {
    const host = extractHost(raw);
    if (host && /^[a-zA-Z0-9.-]+$/.test(host)) {
      if (host === '127.0.0.1' || host === 'localhost') {
        return 'http://localhost:8080';
      }
      return `http://${host}:8080`;
    }
  }
  return Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';
}

export const DEFAULT_API_BASE = detectDefaultApiBase();

let cachedAuth = null;
let cachedApiBase = DEFAULT_API_BASE;
let unauthorizedHandler = null;

export function setOnUnauthorized(handler) {
  unauthorizedHandler = handler;
}

function isValidServerUrl(url) {
  const s = String(url || '').trim();
  if (/^https?:\/\/\d+\.\d+\.\d+\.\d+\.\d+/i.test(s)) {
    return false;
  }
  return /^https?:\/\/[a-zA-Z0-9.-]+(:\d{2,5})?$/i.test(s);
}

export async function initApiSession() {
  try {
    const [rawAuth, rawUrl] = await Promise.all([
      AsyncStorage.getItem(AUTH_STORAGE_KEY),
      AsyncStorage.getItem(API_URL_STORAGE_KEY),
    ]);
    cachedAuth = rawAuth ? JSON.parse(rawAuth) : null;
    const trimmed = rawUrl ? rawUrl.trim().replace(/\/+$/, '') : '';
    const isLanHost = /^https?:\/\/192\.168\.|^https?:\/\/10\.(?!0\.2\.2)/i.test(DEFAULT_API_BASE);
    const savedIsEmulator = /10\.0\.2\.2/i.test(trimmed);

    if (trimmed && isValidServerUrl(trimmed) && !(isLanHost && savedIsEmulator)) {
      cachedApiBase = trimmed;
    } else {
      cachedApiBase = DEFAULT_API_BASE;
      if (rawUrl) {
        await AsyncStorage.removeItem(API_URL_STORAGE_KEY).catch(() => {});
      }
    }
  } catch {
    cachedAuth = null;
  }
  return { auth: cachedAuth, apiBase: cachedApiBase };
}

export function getApiBase() {
  return cachedApiBase;
}

export async function setApiBase(url) {
  const candidate = String(url || '').trim().replace(/\/+$/, '');
  const clean = candidate && isValidServerUrl(candidate) ? candidate : DEFAULT_API_BASE;
  cachedApiBase = clean;
  try {
    await AsyncStorage.setItem(API_URL_STORAGE_KEY, clean);
  } catch {
    // Ignore storage errors
  }
  return clean;
}

export function getStoredAuth() {
  return cachedAuth;
}

export async function saveStoredAuth(auth) {
  cachedAuth = auth || null;
  try {
    if (auth) {
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
    } else {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (cachedAuth?.token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${cachedAuth.token}`);
  }

  let response;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    response = await fetch(`${cachedApiBase}${path}`, {
      ...options,
      headers,
      ...(controller ? { signal: controller.signal } : {}),
    });
  } catch {
    throw new Error(
      `Cannot reach server at ${cachedApiBase}. Check that Spring Boot is running on port 8080 and phone/PC share Wi-Fi.`
    );
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (response.status === 401 && !path.startsWith('/api/auth/login')) {
    await saveStoredAuth(null);
    unauthorizedHandler?.(
      (data && typeof data === 'object' && data.message) || 'Session expired. Please sign in.'
    );
  }

  if (!response.ok) {
    const message =
      (data && typeof data === 'object' && data.message) ||
      (typeof data === 'string' && data) ||
      `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return data;
}

export async function login(username, password, role = '') {
  const payload = { username, password };
  if (role) payload.role = role;
  const data = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await saveStoredAuth(data);
  return data;
}

export async function signupCustomer(payload) {
  const data = await request('/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await saveStoredAuth(data);
  return data;
}

export function forgotPassword(identifier) {
  return request('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier }),
  });
}

export function resetPassword(payload) {
  return request('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function changePassword(payload) {
  return request('/api/auth/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function updateProfile(payload) {
  const data = await request('/api/auth/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await saveStoredAuth(data);
  return data;
}

export async function logout() {
  try {
    await request('/api/auth/logout', { method: 'POST' });
  } catch {
    // Ignore network errors during logout
  } finally {
    await saveStoredAuth(null);
  }
}

export function getCurrentUser() {
  return request('/api/auth/me');
}

export function photoFullUrl(photoUrl) {
  if (!photoUrl) return '';
  if (photoUrl.startsWith('http://') || photoUrl.startsWith('https://')) {
    return photoUrl;
  }
  return `${cachedApiBase}${photoUrl.startsWith('/') ? '' : '/'}${photoUrl}`;
}

export function listParcels(filters = {}) {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.area) params.set('area', filters.area);
  if (filters.deliveryBoy) params.set('deliveryBoy', filters.deliveryBoy);
  if (filters.date) params.set('date', filters.date);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  if (filters.paymentType) params.set('paymentType', filters.paymentType);
  if (filters.search) params.set('search', filters.search);
  if (filters.assignedToMe) params.set('assignedToMe', 'true');
  const query = params.toString();
  return request(`/api/parcels${query ? `?${query}` : ''}`);
}

export function getParcel(parcelNo) {
  return request(`/api/parcels/${encodeURIComponent(parcelNo)}`);
}

export function createParcel(payload) {
  return request('/api/parcels', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function uploadParcelPhoto(parcelNo, asset) {
  const formData = new FormData();
  const uri = asset.uri;
  const name = asset.fileName || `${parcelNo}_${Date.now()}.jpg`;
  const type = asset.mimeType || 'image/jpeg';
  formData.append('file', { uri, name, type });
  return request(`/api/parcels/${encodeURIComponent(parcelNo)}/photo`, {
    method: 'POST',
    body: formData,
  });
}

export function assignDeliveryBoy(parcelNo, deliveryBoy) {
  return request(`/api/parcels/${encodeURIComponent(parcelNo)}/assign`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deliveryBoy }),
  });
}

export function updateParcelPhone(parcelNo, senderPhone) {
  return request(`/api/parcels/${encodeURIComponent(parcelNo)}/phone`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ senderPhone }),
  });
}

export function updateParcelStatus(parcelNo, status, paymentMode = null, extra = {}) {
  const body = { status, ...extra };
  if (paymentMode) {
    body.paymentMode = paymentMode;
  }
  return request(`/api/parcels/${encodeURIComponent(parcelNo)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function trackParcel(code) {
  return request(`/api/parcels/track/${encodeURIComponent(code)}`);
}

export function getParcelDetails(parcelNo) {
  return request(`/api/parcels/${encodeURIComponent(parcelNo)}/details`);
}

export function updateParcel(parcelNo, payload) {
  return request(`/api/parcels/${encodeURIComponent(parcelNo)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function cancelParcel(parcelNo, reason) {
  return request(`/api/parcels/${encodeURIComponent(parcelNo)}/cancel`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
}

export function getDailyReport(date) {
  const query = date ? `?date=${encodeURIComponent(date)}` : '';
  return request(`/api/reports/daily${query}`);
}

export function getDashboardReport(from, to) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const query = params.toString();
  return request(`/api/reports/dashboard${query ? `?${query}` : ''}`);
}

export function listShops(search = '', options = {}) {
  const params = new URLSearchParams();
  if (search && search.trim()) params.set('search', search.trim());
  if (options.type) params.set('type', options.type);
  if (options.includeInactive) params.set('includeInactive', 'true');
  const query = params.toString();
  return request(`/api/shops${query ? `?${query}` : ''}`);
}

export function createShop(payload) {
  return request('/api/shops', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function updateShop(id, payload) {
  return request(`/api/shops/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bodyFromPayload(payload)),
  });
}

function bodyFromPayload(payload) {
  return payload;
}

export function deleteShop(id) {
  return request(`/api/shops/${id}`, {
    method: 'DELETE',
  });
}

export function restoreShop(id) {
  return request(`/api/shops/${id}/restore`, {
    method: 'PATCH',
  });
}

export function listRoutes() {
  return request('/api/routes');
}

export function updateRouteStops(routeId, payload) {
  return request(`/api/routes/${routeId}/stops`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function getRouteSheet(routeId, date = '') {
  const query = date ? `?date=${encodeURIComponent(date)}` : '';
  return request(`/api/routes/${routeId}/sheet${query}`);
}

export function listAreas(includeInactive = false) {
  return request(`/api/areas${includeInactive ? '?includeInactive=true' : ''}`);
}

export function createArea(payload) {
  return request('/api/areas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function updateArea(id, payload) {
  return request(`/api/areas/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function toggleArea(id) {
  return request(`/api/areas/${id}/toggle`, { method: 'PATCH' });
}

export function listCustomers(search = '', includeInactive = false) {
  const params = new URLSearchParams();
  if (search && search.trim()) params.set('search', search.trim());
  if (includeInactive) params.set('includeInactive', 'true');
  const q = params.toString();
  return request(`/api/customers${q ? `?${q}` : ''}`);
}

export function getCustomerParcels(id) {
  return request(`/api/customers/${id}/parcels`);
}

export function createCustomer(payload) {
  return request('/api/customers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function updateCustomer(id, payload) {
  return request(`/api/customers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function toggleCustomer(id) {
  return request(`/api/customers/${id}/toggle`, { method: 'PATCH' });
}

export function listStaff(includeInactive = false) {
  return request(`/api/staff${includeInactive ? '?includeInactive=true' : ''}`);
}

export function createStaff(payload) {
  return request('/api/staff', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function updateStaff(id, payload) {
  return request(`/api/staff/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function toggleStaff(id) {
  return request(`/api/staff/${id}/toggle`, { method: 'PATCH' });
}

export function listPayments(filters = {}) {
  const params = new URLSearchParams();
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  if (filters.mode) params.set('mode', filters.mode);
  if (filters.search) params.set('search', filters.search);
  const q = params.toString();
  return request(`/api/payments${q ? `?${q}` : ''}`);
}

export function collectPayment(parcelNo, payload) {
  return request(`/api/parcels/${encodeURIComponent(parcelNo)}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function refundPayment(id, payloadOrNotes = '') {
  if (payloadOrNotes && typeof payloadOrNotes === 'object') {
    return request(`/api/payments/${id}/refund`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payloadOrNotes),
    });
  }
  const q = payloadOrNotes ? `?notes=${encodeURIComponent(payloadOrNotes)}` : '';
  return request(`/api/payments/${id}/refund${q}`, { method: 'POST' });
}

export function listRefunds(from = '', to = '') {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const q = params.toString();
  return request(`/api/refunds${q ? `?${q}` : ''}`);
}

export function getRoleSummary() {
  return request('/api/reports/role-summary');
}

export function getCompanySettings() {
  return request('/api/settings');
}

export function updateCompanySettings(payload) {
  return request('/api/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function listNotifications() {
  return request('/api/notifications');
}

export function markNotificationRead(id) {
  return request(`/api/notifications/${id}/read`, { method: 'PATCH' });
}

export function markAllNotificationsRead() {
  return request('/api/notifications/read-all', { method: 'PATCH' });
}

export function listAuditLogs() {
  return request('/api/audit-logs');
}

export function getDailyDeliveries(date = '') {
  const q = date ? `?date=${encodeURIComponent(date)}` : '';
  return request(`/api/deliveries/daily${q}`);
}

export function confirmParcelDelivery(parcelNo, payload) {
  return request(`/api/deliveries/${encodeURIComponent(parcelNo)}/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function getParcelAttempts(parcelNo) {
  return request(`/api/deliveries/${encodeURIComponent(parcelNo)}/attempts`);
}

export function getCollectionReport(date = '', dateBy = 'payment') {
  const params = new URLSearchParams();
  if (date) params.set('date', date);
  if (dateBy) params.set('dateBy', dateBy);
  const q = params.toString();
  return request(`/api/deliveries/collection-report${q ? `?${q}` : ''}`);
}

export function recordDriverHandover(payload) {
  return request('/api/deliveries/handovers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function verifyDriverHandover(id, payload) {
  return request(`/api/deliveries/handovers/${id}/verify`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function listShopAccounts(search = '') {
  const q = search && search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
  return request(`/api/shop-accounts${q}`);
}

export function getShopStatement(shopId, shopName = '') {
  const q = shopName ? `?shopName=${encodeURIComponent(shopName)}` : '';
  return request(`/api/shop-accounts/${shopId || 0}/statement${q}`);
}

export function recordShopPayment(payload) {
  return request('/api/shop-accounts/payments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}


export function getDailyAssignment(date = '') {
  const q = date ? `?date=${encodeURIComponent(date)}` : '';
  return request(`/api/assignments/daily${q}`);
}

export function assignDateToStaff(payload) {
  return request('/api/assignments/daily', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function listFailedAndReturns(status = '') {
  const q = status ? `?status=${encodeURIComponent(status)}` : '';
  return request(`/api/returns${q}`);
}

export function requestParcelReturn(parcelNo, payload) {
  return request(`/api/returns/${encodeURIComponent(parcelNo)}/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function approveParcelReturn(parcelNo, payload = {}) {
  return request(`/api/returns/${encodeURIComponent(parcelNo)}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function rejectParcelReturn(parcelNo, payload) {
  return request(`/api/returns/${encodeURIComponent(parcelNo)}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function rescheduleParcel(parcelNo, payload) {
  return request(`/api/returns/${encodeURIComponent(parcelNo)}/reschedule`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function updateReturnProgress(parcelNo, payload) {
  return request(`/api/returns/${encodeURIComponent(parcelNo)}/progress`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}
