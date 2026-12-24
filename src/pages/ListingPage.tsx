import { CalendarDays, MapPin, Star, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import MapPanel from '../components/MapPanel'
import { useAuth } from '../context/useAuth'
import { ApiError, api } from '../services/api'
import type { Listing, Review } from '../types'
import { formatINR } from '../utils/formatCurrency'

const today = new Date().toISOString().slice(0, 10)

export default function ListingPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [result, setResult] = useState<{ id: string; listing: Listing | null; reviews: Review[]; error: string } | null>(null)
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [guests, setGuests] = useState(1)
  const [bookingMessage, setBookingMessage] = useState('')
  const [bookingLoading, setBookingLoading] = useState(false)
  const loading = !result || result.id !== id
  const listing = loading ? null : result.listing
  const reviews = loading ? [] : result.reviews
  const error = loading ? '' : result.error
  const mapListings = useMemo(() => listing ? [listing] : [], [listing])

  useEffect(() => {
    const controller = new AbortController()
    api.listing(id, controller.signal)
      .then(({ listing, reviews: listingReviews }) => {
        setResult({ id, listing, reviews: listingReviews, error: '' })
      })
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === 'AbortError') return
        setResult({
          id,
          listing: null,
          reviews: [],
          error: cause instanceof ApiError ? cause.message : 'We could not load this stay.',
        })
      })
    return () => controller.abort()
  }, [id])

  async function bookStay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) {
      navigate('/auth')
      return
    }
    if (!listing) return
    setBookingMessage('')
    setBookingLoading(true)
    try {
      await api.createBooking(listing._id, checkIn, checkOut, guests)
      setBookingMessage('Your stay is confirmed. Find it anytime in My trips.')
    } catch (cause) {
      setBookingMessage(cause instanceof Error ? cause.message : 'We could not complete this booking.')
    } finally {
      setBookingLoading(false)
    }
  }

  if (loading) return <main className="page-shell state-card">Loading this stay…</main>
  if (error || !listing) return <main className="page-shell state-card error-state"><h1>Stay unavailable</h1><p>{error || 'This listing could not be found.'}</p><Link className="primary-button" to="/">Explore stays</Link></main>

  const cover = listing.images[0]
  return (
    <main className="detail-page page-shell">
      <Link to="/" className="back-link">← Back to all stays</Link>
      <div className="detail-heading">
        <div><p className="eyebrow">{listing.propertyType.toUpperCase()} · {listing.location.country.toUpperCase()}</p><h1>{listing.title}</h1></div>
        <span className="detail-rating"><Star size={16} fill="currentColor" /> {listing.reviewSummary?.average?.toFixed(1) ?? 'New'} · {reviews.length} reviews</span>
      </div>
      <section className="photo-gallery">
        {cover ? <img src={cover} alt={listing.title} /> : <div className="image-placeholder gallery-placeholder"><span>{listing.propertyType}</span></div>}
        <div className="gallery-side">
          {listing.images.slice(1, 3).map((image) => <img key={image} src={image} alt={`${listing.title} interior`} />)}
          {!listing.images.length && <div className="gallery-note">A lovely place to call home for a while.</div>}
          {listing.images.length === 1 && <div className="gallery-note">Make yourself at home.</div>}
        </div>
      </section>
      <div className="detail-columns">
        <section className="detail-main">
          <div className="host-intro"><div><h2>{listing.propertyType} hosted by {typeof listing.host === 'string' ? 'a local host' : listing.host.name}</h2><p>{listing.maxGuests} guests · {listing.location.city}, {listing.location.country}</p></div><div className="host-avatar">{typeof listing.host === 'string' ? 'S' : listing.host.name[0]}</div></div>
          <div className="detail-feature"><MapPin /><div><strong>Thoughtful location</strong><p>{listing.location.address || `${listing.location.city}, ${listing.location.country}`}</p></div></div>
          <p className="description">{listing.description}</p>
          {listing.amenities.length > 0 && <section className="amenities"><h2>What this place offers</h2><div className="amenity-list">{listing.amenities.map((amenity) => <span key={amenity}>{amenity}</span>)}</div></section>}
          <section className="map-section"><h2>Where you’ll be</h2><MapPanel listings={mapListings} /><p className="muted">{listing.location.city}, {listing.location.country}</p></section>
          <section className="reviews-section">
            <h2><Star size={19} fill="currentColor" /> {listing.reviewSummary?.average?.toFixed(1) ?? 'New'} · {reviews.length} reviews</h2>
            {reviews.length ? <div className="review-grid">{reviews.map((review) => <article className="review-card" key={review._id}><strong>{review.guest?.name ?? 'Guest'}</strong><p className="muted">{new Date(review.createdAt).toLocaleDateString()} · {'★'.repeat(review.rating)}</p><p>{review.comment}</p></article>)}</div> : <p className="muted">No reviews yet. Completed guests can share their experience.</p>}
          </section>
        </section>
        <aside className="booking-card">
          <div className="booking-price"><strong>{formatINR(listing.pricePerNight)}</strong> <span>night</span></div>
          <form onSubmit={bookStay} className="booking-form">
            <div className="date-row">
              <label>CHECK-IN<input type="date" required min={today} value={checkIn} onChange={(event) => setCheckIn(event.target.value)} /></label>
              <label>CHECKOUT<input type="date" required min={checkIn || today} value={checkOut} onChange={(event) => setCheckOut(event.target.value)} /></label>
            </div>
            <label className="guest-select"><Users size={17} /> Guests<select value={guests} onChange={(event) => setGuests(Number(event.target.value))}>{Array.from({ length: listing.maxGuests }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1} {index === 0 ? 'guest' : 'guests'}</option>)}</select></label>
            <button className="primary-button full-button" disabled={bookingLoading}>{bookingLoading ? 'Confirming…' : user ? 'Reserve your stay' : 'Sign in to reserve'}</button>
            {bookingMessage && <p className={bookingMessage.startsWith('Your stay') ? 'success-message' : 'form-error'} role="status">{bookingMessage}</p>}
            <p className="muted booking-note"><CalendarDays size={14} /> You won’t be charged yet</p>
          </form>
        </aside>
      </div>
    </main>
  )
}
