/**
 * api.js — Thin fetch wrapper for all RoomieMatch API calls.
 *
 * - Reads the JWT from localStorage (set by AuthContext on login).
 * - BASE_URL is set via VITE_API_URL environment variable.
 *   Local dev:  set VITE_API_URL=http://localhost:4000/api  (in .env.client)
 *   Production: set VITE_API_URL=https://your-railway-backend.up.railway.app/api
 * - Never exposes secrets or tokens in URLs.
 */

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

function getToken() {
  return localStorage.getItem("roomiematch_jwt") || null;
}

function authHeaders(extra = {}) {
  const token = getToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra
  };
}

async function handleResponse(res) {
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { message: text }; }
  if (!res.ok) throw new Error(data.error || data.message || `HTTP ${res.status}`);
  return data;
}

// ── Auth ───────────────────────────────────────────────────────────────────

export async function apiRegister(name, email, password, role, phone) {
  const res = await fetch(`${BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password, role, phone })
  });
  return handleResponse(res);
}

export async function apiLogin(email, password) {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  return handleResponse(res);
}

/** Send Google ID token to backend for server-side validation + OTP dispatch. */
export async function apiGoogleAuth(credential) {
  const res = await fetch(`${BASE_URL}/auth/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ credential })
  });
  return handleResponse(res);
}

/** Submit 6-digit OTP after Google sign-in. */
export async function apiVerifyOtp(pendingId, otp) {
  const res = await fetch(`${BASE_URL}/auth/otp/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pendingId, otp })
  });
  return handleResponse(res);
}

/** Resend OTP (60-second cooldown enforced server-side). */
export async function apiResendOtp(pendingId) {
  const res = await fetch(`${BASE_URL}/auth/otp/resend`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pendingId })
  });
  return handleResponse(res);
}

export async function apiGetMe() {
  const res = await fetch(`${BASE_URL}/auth/me`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}

// ── Profile image ──────────────────────────────────────────────────────────

export async function apiUploadProfileImage(file) {
  const form = new FormData();
  form.append("image", file);
  const res = await fetch(`${BASE_URL}/profile`, {
    method: "POST",
    headers: authHeaders(),   // no Content-Type — browser sets multipart boundary
    body: form
  });
  return handleResponse(res);
}

export async function apiDeleteProfileImage() {
  const res = await fetch(`${BASE_URL}/profile`, {
    method: "DELETE",
    headers: authHeaders()
  });
  return handleResponse(res);
}

// ── Verification document ──────────────────────────────────────────────────

export async function apiUploadVerificationDoc(file, documentType) {
  const form = new FormData();
  form.append("document", file);
  form.append("document_type", documentType);
  const res = await fetch(`${BASE_URL}/verification`, {
    method: "POST",
    headers: authHeaders(),
    body: form
  });
  return handleResponse(res);
}

export async function apiGetVerificationStatus() {
  const res = await fetch(`${BASE_URL}/verification/status`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}

/** Admin: URL for securely viewing a user's verification document. */
export function apiVerificationDocUrl(userId) {
  return `${BASE_URL}/verification/doc/${userId}`;
}

export async function apiApproveVerification(userId) {
  const res = await fetch(`${BASE_URL}/verification/${userId}/approve`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({})
  });
  return handleResponse(res);
}

export async function apiRejectVerification(userId, reason) {
  const res = await fetch(`${BASE_URL}/verification/${userId}/reject`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ reason })
  });
  return handleResponse(res);
}

export async function apiListPendingVerifications() {
  const res = await fetch(`${BASE_URL}/verification/pending`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}

// ── Property images ────────────────────────────────────────────────────────

export async function apiUploadPropertyImages(propertyId, files) {
  const form = new FormData();
  Array.from(files).forEach((f) => form.append("images", f));
  const res = await fetch(`${BASE_URL}/properties/${propertyId}/images`, {
    method: "POST",
    headers: authHeaders(),
    body: form
  });
  return handleResponse(res);
}

export async function apiGetPropertyImages(propertyId) {
  const res = await fetch(`${BASE_URL}/properties/${propertyId}/images`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}

export async function apiDeletePropertyImage(imageId) {
  const res = await fetch(`${BASE_URL}/properties/images/${imageId}`, {
    method: "DELETE",
    headers: authHeaders()
  });
  return handleResponse(res);
}

export async function apiSetPrimaryPropertyImage(imageId) {
  const res = await fetch(`${BASE_URL}/properties/images/${imageId}/primary`, {
    method: "PATCH",
    headers: authHeaders()
  });
  return handleResponse(res);
}

// ── Properties CRUD ────────────────────────────────────────────────────────

export async function apiGetProperties(filters = {}) {
  const params = new URLSearchParams();
  Object.keys(filters).forEach((key) => {
    if (filters[key] !== undefined && filters[key] !== "") {
      params.append(key, filters[key]);
    }
  });

  const res = await fetch(`${BASE_URL}/properties?${params.toString()}`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}

export async function apiGetPropertyDetails(id) {
  const res = await fetch(`${BASE_URL}/properties/${id}`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}

export async function apiAddProperty(data) {
  const res = await fetch(`${BASE_URL}/properties`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}

export async function apiEditProperty(id, data) {
  const res = await fetch(`${BASE_URL}/properties/${id}`, {
    method: "PUT",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}

export async function apiDeleteProperty(id) {
  const res = await fetch(`${BASE_URL}/properties/${id}`, {
    method: "DELETE",
    headers: authHeaders()
  });
  return handleResponse(res);
}

export async function apiToggleVerifyProperty(id, isVerified) {
  const res = await fetch(`${BASE_URL}/properties/${id}/verify`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ isVerified })
  });
  return handleResponse(res);
}

// ── Roommates ──────────────────────────────────────────────────────────────

export async function apiGetRoommates() {
  const res = await fetch(`${BASE_URL}/roommates`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}

// ── Applications ───────────────────────────────────────────────────────────

export async function apiGetApplications() {
  const res = await fetch(`${BASE_URL}/applications`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}

export async function apiApplyForProperty(data) {
  const res = await fetch(`${BASE_URL}/applications`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}

export async function apiUpdateApplicationStatus(id, status) {
  const res = await fetch(`${BASE_URL}/applications/${id}/status`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ status })
  });
  return handleResponse(res);
}

// ── Messages / Chat ────────────────────────────────────────────────────────

export async function apiGetThreads() {
  const res = await fetch(`${BASE_URL}/messages/threads`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}

export async function apiGetMessages(threadId) {
  const res = await fetch(`${BASE_URL}/messages/threads/${threadId}`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}

export async function apiSendMessage(threadId, text) {
  const res = await fetch(`${BASE_URL}/messages/threads/${threadId}`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ text })
  });
  return handleResponse(res);
}

export async function apiGetOrCreateThread(recipientId, propertyId = null) {
  const res = await fetch(`${BASE_URL}/messages/threads`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ recipientId, propertyId })
  });
  return handleResponse(res);
}

// ── Admin ──────────────────────────────────────────────────────────────────

export async function apiAdminGetUsers(filters = {}) {
  const params = new URLSearchParams();
  if (filters.search) params.append("search", filters.search);
  if (filters.role)   params.append("role",   filters.role);
  const res = await fetch(`${BASE_URL}/admin/users?${params.toString()}`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}

export async function apiAdminGetUser(id) {
  const res = await fetch(`${BASE_URL}/admin/users/${id}`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}

export async function apiAdminDeleteUser(id) {
  const res = await fetch(`${BASE_URL}/admin/users/${id}`, {
    method: "DELETE",
    headers: authHeaders()
  });
  return handleResponse(res);
}

export async function apiAdminToggleUserVerification(id, isVerified) {
  const res = await fetch(`${BASE_URL}/admin/users/${id}/verify`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ isVerified })
  });
  return handleResponse(res);
}

export async function apiAdminGetStats() {
  const res = await fetch(`${BASE_URL}/admin/stats`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}

// ── Notifications ──────────────────────────────────────────────────────────

export async function apiGetNotifications() {
  const res = await fetch(`${BASE_URL}/notifications`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}

export async function apiMarkNotificationRead(id) {
  const res = await fetch(`${BASE_URL}/notifications/${id}/read`, {
    method: "PATCH",
    headers: authHeaders()
  });
  return handleResponse(res);
}

export async function apiMarkAllNotificationsRead() {
  const res = await fetch(`${BASE_URL}/notifications/read-all`, {
    method: "PATCH",
    headers: authHeaders()
  });
  return handleResponse(res);
}

export async function apiDeleteNotification(id) {
  const res = await fetch(`${BASE_URL}/notifications/${id}`, {
    method: "DELETE",
    headers: authHeaders()
  });
  return handleResponse(res);
}

// ── Public user profile ────────────────────────────────────────────────────

export async function apiGetUser(id) {
  const res = await fetch(`${BASE_URL}/roommates/${id}`, {
    headers: authHeaders()
  });
  return handleResponse(res);
}
