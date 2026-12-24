import type { Booking, Listing, Review, User } from '../types'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const TOKEN_KEY = 'stayfinder-token'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY)
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(body.error?.message ?? 'The request could not be completed', response.status)
  }
  return body.data as T
}

export const api = {
  me: () => request<{ user: User }>('/auth/me'),
  login: (email: string, password: string) =>
    request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (name: string, email: string, password: string, role: User['role']) =>
    request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    }),
  listings: (params: URLSearchParams, signal?: AbortSignal) =>
    request<Listing[]>(`/listings?${params.toString()}`, { signal }),
  listing: (id: string, signal?: AbortSignal) =>
    request<{ listing: Listing; reviews: Review[]; reviewSummary: { average: number | null; count: number } }>(
      `/listings/${id}`,
      { signal },
    ),
  createListing: (payload: unknown) =>
    request<Listing>('/listings', { method: 'POST', body: JSON.stringify(payload) }),
  updateListing: (id: string, payload: unknown) =>
    request<Listing>(`/listings/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteListing: (id: string) => request<void>(`/listings/${id}`, { method: 'DELETE' }),
  hostDashboard: () =>
    request<{ listings: Listing[]; bookings: Booking[]; reviews: unknown[] }>('/listings/host/mine'),
  bookings: () => request<Booking[]>('/bookings/mine'),
  createBooking: (listingId: string, checkIn: string, checkOut: string, guests: number) =>
    request<Booking>(`/bookings/${listingId}`, {
      method: 'POST',
      body: JSON.stringify({ checkIn, checkOut, guests }),
    }),
  cancelBooking: (id: string) =>
    request<Booking>(`/bookings/${id}/cancel`, { method: 'PATCH' }),
  createReview: (bookingId: string, rating: number, comment: string) =>
    request<Review>('/reviews', {
      method: 'POST',
      body: JSON.stringify({ bookingId, rating, comment }),
    }),
}

export { TOKEN_KEY }
