import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { ApiError, api } from '../services/api'
import type { Booking, Listing } from '../types'
import { formatINR } from '../utils/formatCurrency'

type ListingDraft = {
  title: string
  description: string
  propertyType: string
  city: string
  country: string
  address: string
  longitude: string
  latitude: string
  pricePerNight: string
  maxGuests: string
  amenities: string
  images: string
}

const emptyDraft: ListingDraft = {
  title: '', description: '', propertyType: 'Apartment', city: '', country: '',
  address: '', longitude: '', latitude: '', pricePerNight: '', maxGuests: '2',
  amenities: '', images: '',
}
const REFERENCE_TIME = Date.now()

function draftFromListing(listing: Listing): ListingDraft {
  return {
    title: listing.title,
    description: listing.description,
    propertyType: listing.propertyType,
    city: listing.location.city,
    country: listing.location.country,
    address: listing.location.address ?? '',
    longitude: String(listing.location.coordinates[0]),
    latitude: String(listing.location.coordinates[1]),
    pricePerNight: String(listing.pricePerNight),
    maxGuests: String(listing.maxGuests),
    amenities: listing.amenities.join(', '),
    images: listing.images.join(', '),
  }
}

function listingPayload(draft: ListingDraft) {
  return {
    title: draft.title,
    description: draft.description,
    propertyType: draft.propertyType,
    location: {
      city: draft.city,
      country: draft.country,
      address: draft.address,
      coordinates: [Number(draft.longitude), Number(draft.latitude)],
    },
    pricePerNight: Number(draft.pricePerNight),
    maxGuests: Number(draft.maxGuests),
    amenities: draft.amenities.split(',').map((item) => item.trim()).filter(Boolean),
    images: draft.images.split(',').map((item) => item.trim()).filter(Boolean),
  }
}

export default function DashboardPage() {
  const { user, loading: authLoading, signOut } = useAuth()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [listings, setListings] = useState<Listing[]>([])
  const [draft, setDraft] = useState<ListingDraft>(emptyDraft)
  const [editingId, setEditingId] = useState('')
  const [pageLoading, setPageLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reviewedBookings, setReviewedBookings] = useState<string[]>([])
  const [reviewDrafts, setReviewDrafts] = useState<Record<string, { rating: number; comment: string }>>({})

  useEffect(() => {
    if (!user) {
      return
    }
    const load = user.role === 'host'
      ? api.hostDashboard().then((result) => { setListings(result.listings); setBookings(result.bookings) })
      : api.bookings().then(setBookings)
    load
      .catch((cause: unknown) => setError(cause instanceof ApiError ? cause.message : 'We could not load your dashboard.'))
      .finally(() => setPageLoading(false))
  }, [user])

  if (authLoading) return <main className="page-shell state-card">Checking your account…</main>
  if (!user) return <Navigate to="/auth" replace />

  function updateDraft(field: keyof ListingDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  async function saveListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    setSaving(true)
    try {
      const saved = editingId
        ? await api.updateListing(editingId, listingPayload(draft))
        : await api.createListing(listingPayload(draft))
      setListings((current) => editingId
        ? current.map((item) => item._id === saved._id ? saved : item)
        : [saved, ...current])
      setDraft(emptyDraft)
      setEditingId('')
      setNotice(editingId ? 'Your listing has been updated.' : 'Your listing is live in the search results.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We could not save your listing.')
    } finally {
      setSaving(false)
    }
  }

  async function removeListing(id: string) {
    if (!window.confirm('Delete this listing? This cannot be undone.')) return
    setError('')
    try {
      await api.deleteListing(id)
      setListings((current) => current.filter((listing) => listing._id !== id))
      setNotice('Listing deleted.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We could not delete this listing.')
    }
  }

  async function cancelBooking(id: string) {
    setError('')
    try {
      await api.cancelBooking(id)
      setBookings((current) => current.map((booking) => booking._id === id ? { ...booking, status: 'cancelled' } : booking))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We could not cancel this booking.')
    }
  }

  async function submitReview(booking: Booking) {
    const review = reviewDrafts[booking._id] ?? { rating: 5, comment: '' }
    setError('')
    try {
      await api.createReview(booking._id, review.rating, review.comment)
      setReviewedBookings((current) => [...current, booking._id])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We could not submit your review.')
    }
  }

  const hostBookings = bookings.filter((booking) => booking.status === 'confirmed')
  const activeGuestBookings = bookings.filter((booking) => booking.status === 'confirmed')

  return (
    <main className="page-shell dashboard-page">
      <div className="dashboard-heading">
        <div><p className="eyebrow">{user.role === 'host' ? 'YOUR HOST SPACE' : 'YOUR TRAVEL SPACE'}</p><h1>{user.role === 'host' ? 'Hosting, made simple.' : `Good to see you, ${user.name.split(' ')[0]}.`}</h1></div>
        <div className="dashboard-user-actions"><span className="role-pill">{user.role}</span><button className="text-button" onClick={signOut}>Sign out</button></div>
      </div>
      {error && <div className="alert error-state" role="alert">{error}</div>}
      {notice && <div className="alert success-message" role="status">{notice}</div>}
      {pageLoading ? <div className="state-card">Loading your space…</div> : user.role === 'host' ? (
        <div className="dashboard-grid">
          <section className="dashboard-panel">
            <div className="section-heading"><div><p className="eyebrow">YOUR HOMES</p><h2>Listings</h2></div><span>{listings.length} total</span></div>
            {listings.length ? <div className="host-listings">{listings.map((listing) => (
              <article className="host-listing" key={listing._id}>
                {listing.images[0] ? <img src={listing.images[0]} alt="" /> : <div className="host-image-fallback">⌂</div>}
                <div className="host-listing-copy"><h3>{listing.title}</h3><p className="muted">{listing.location.city}, {listing.location.country} · {formatINR(listing.pricePerNight)}/night</p></div>
                <div className="host-listing-actions"><button className="text-button" onClick={() => { setEditingId(listing._id); setDraft(draftFromListing(listing)); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Edit</button><button className="text-button danger-text" onClick={() => void removeListing(listing._id)}>Delete</button></div>
              </article>
            ))}</div> : <p className="muted">Your first listing starts here. Add a stay to welcome your first guest.</p>}
            <div className="section-heading upcoming-heading"><div><p className="eyebrow">UPCOMING STAYS</p><h2>Guest bookings</h2></div><span>{hostBookings.length} bookings</span></div>
            {hostBookings.length ? hostBookings.map((booking) => <BookingSummary key={booking._id} booking={booking} host />) : <p className="muted">Upcoming guest bookings will appear here.</p>}
          </section>
          <section className="dashboard-panel listing-editor-panel">
            <p className="eyebrow">{editingId ? 'MAKE IT JUST RIGHT' : 'OPEN YOUR DOOR'}</p>
            <h2>{editingId ? 'Edit your listing' : 'Create a listing'}</h2>
            <ListingEditor draft={draft} updateDraft={updateDraft} onSubmit={saveListing} saving={saving} editing={Boolean(editingId)} onCancel={() => { setEditingId(''); setDraft(emptyDraft) }} />
          </section>
        </div>
      ) : (
        <section className="dashboard-panel guest-bookings">
          <div className="section-heading"><div><p className="eyebrow">YOUR JOURNEYS</p><h2>My trips</h2></div><span>{activeGuestBookings.length} upcoming</span></div>
          {!bookings.length && <div className="state-card"><span className="state-icon">✦</span><h2>Your next stay is waiting</h2><p>Explore unique stays and plan a little getaway.</p><a className="primary-button" href="/">Explore stays</a></div>}
          {bookings.map((booking) => <BookingSummary key={booking._id} booking={booking} onCancel={() => void cancelBooking(booking._id)} onReview={(rating, comment) => setReviewDrafts((current) => ({ ...current, [booking._id]: { rating, comment } }))} reviewDraft={reviewDrafts[booking._id]} reviewed={reviewedBookings.includes(booking._id)} onSubmitReview={() => void submitReview(booking)} />)}
        </section>
      )}
    </main>
  )
}

function ListingEditor({
  draft, updateDraft, onSubmit, saving, editing, onCancel,
}: {
  draft: ListingDraft
  updateDraft: (field: keyof ListingDraft, value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  saving: boolean
  editing: boolean
  onCancel: () => void
}) {
  return (
    <form className="stack-form listing-editor" onSubmit={onSubmit}>
      <label>Listing title<input required minLength={5} maxLength={120} value={draft.title} onChange={(event) => updateDraft('title', event.target.value)} /></label>
      <label>About this place<textarea required minLength={20} rows={4} value={draft.description} onChange={(event) => updateDraft('description', event.target.value)} /></label>
      <label>Property type<select value={draft.propertyType} onChange={(event) => updateDraft('propertyType', event.target.value)}>{['Apartment', 'Cabin', 'House', 'Loft', 'Tiny home', 'Villa'].map((type) => <option key={type}>{type}</option>)}</select></label>
      <div className="form-two"><label>City<input required value={draft.city} onChange={(event) => updateDraft('city', event.target.value)} /></label><label>Country<input required value={draft.country} onChange={(event) => updateDraft('country', event.target.value)} /></label></div>
      <label>Street / area<input value={draft.address} onChange={(event) => updateDraft('address', event.target.value)} /></label>
      <div className="form-two"><label>Longitude<input type="number" step="any" min="-180" max="180" required value={draft.longitude} onChange={(event) => updateDraft('longitude', event.target.value)} /></label><label>Latitude<input type="number" step="any" min="-90" max="90" required value={draft.latitude} onChange={(event) => updateDraft('latitude', event.target.value)} /></label></div>
      <div className="form-two"><label>Price per night (₹)<input type="number" min="1" required value={draft.pricePerNight} onChange={(event) => updateDraft('pricePerNight', event.target.value)} /></label><label>Max guests<input type="number" min="1" max="30" required value={draft.maxGuests} onChange={(event) => updateDraft('maxGuests', event.target.value)} /></label></div>
      <label>Amenities <span className="muted">(comma separated)</span><input placeholder="Wi-Fi, Kitchen, Patio" value={draft.amenities} onChange={(event) => updateDraft('amenities', event.target.value)} /></label>
      <label>Photo URLs <span className="muted">(comma separated)</span><textarea rows={2} placeholder="https://…" value={draft.images} onChange={(event) => updateDraft('images', event.target.value)} /></label>
      <div className="form-actions"><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Publish listing'}</button>{editing && <button type="button" className="outline-button" onClick={onCancel}>Cancel</button>}</div>
    </form>
  )
}

function BookingSummary({
  booking, host = false, onCancel, onReview, reviewDraft, reviewed, onSubmitReview,
}: {
  booking: Booking
  host?: boolean
  onCancel?: () => void
  onReview?: (rating: number, comment: string) => void
  reviewDraft?: { rating: number; comment: string }
  reviewed?: boolean
  onSubmitReview?: () => void
}) {
  const isComplete = Date.parse(booking.checkOut) < REFERENCE_TIME
  const image = booking.listing?.images?.[0]
  return (
    <article className="booking-summary">
      <div className="booking-summary-main">
        {image ? <img src={image} alt="" /> : <div className="host-image-fallback">⌂</div>}
        <div className="booking-summary-copy">
          <span className={`status-pill ${booking.status}`}>{booking.status}</span>
          <h3>{booking.listing?.title ?? 'Listing'}</h3>
          <p className="muted">{booking.listing?.location?.city} · {new Date(booking.checkIn).toLocaleDateString()} – {new Date(booking.checkOut).toLocaleDateString()}</p>
          <p><strong>{formatINR(booking.totalPrice)}</strong> · {booking.guests} guests</p>
        </div>
        {onCancel && booking.status === 'confirmed' && Date.parse(booking.checkIn) > REFERENCE_TIME && <button className="text-button danger-text" onClick={onCancel}>Cancel trip</button>}
      </div>
      {!host && isComplete && booking.status === 'confirmed' && !reviewed && onReview && (
        <div className="review-compose">
          <label>Rate your stay<select value={reviewDraft?.rating ?? 5} onChange={(event) => onReview(Number(event.target.value), reviewDraft?.comment ?? '')}>{[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} stars</option>)}</select></label>
          <label>Your review<textarea minLength={5} maxLength={1200} required placeholder="What made this stay memorable?" value={reviewDraft?.comment ?? ''} onChange={(event) => onReview(reviewDraft?.rating ?? 5, event.target.value)} /></label>
          <button type="button" className="outline-button" onClick={onSubmitReview}>Share review</button>
        </div>
      )}
      {!host && reviewed && <p className="success-message">Thanks for sharing your stay.</p>}
    </article>
  )
}
