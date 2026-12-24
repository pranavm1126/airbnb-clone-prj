import { Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Listing } from '../types'
import { formatINR } from '../utils/formatCurrency'

export default function ListingCard({ listing }: { listing: Listing }) {
  const image = listing.images[0]
  return (
    <article className="listing-card">
      <Link to={`/listings/${listing._id}`} className="listing-image-link">
        {image ? (
          <img className="listing-image" src={image} alt={listing.title} loading="lazy" />
        ) : (
          <div className="image-placeholder" aria-label="No listing photo">
            <span>{listing.propertyType}</span>
          </div>
        )}
      </Link>
      <Link to={`/listings/${listing._id}`} className="listing-copy">
        <div className="listing-heading">
          <h2>{listing.location.city}, {listing.location.country}</h2>
          <span className="rating"><Star size={14} fill="currentColor" /> {listing.reviewSummary?.average?.toFixed(1) ?? 'New'}</span>
        </div>
        <p>{listing.title}</p>
        <p className="muted">{listing.maxGuests} guests · {listing.propertyType}</p>
        <p className="price"><strong>{formatINR(listing.pricePerNight)}</strong> night</p>
      </Link>
    </article>
  )
}
