import { Search } from 'lucide-react'
import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ListingCard from '../components/ListingCard'
import MapPanel from '../components/MapPanel'
import { ApiError, api } from '../services/api'
import type { Listing } from '../types'

const categories = ['All stays', 'Cabin', 'Apartment', 'House', 'Loft', 'Tiny home']

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [result, setResult] = useState<{ key: string; listings: Listing[]; error: string } | null>(null)
  const [showMap, setShowMap] = useState(false)
  const [category, setCategory] = useState('All stays')
  const [retryCount, setRetryCount] = useState(0)
  const [city, setCity] = useState(searchParams.get('city') ?? '')
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') ?? '')
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') ?? '')
  const [guests, setGuests] = useState(searchParams.get('guests') ?? '1')
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '')
  const queryKey = `${searchParams.toString()}|${category}|${retryCount}`
  const loading = result?.key !== queryKey
  const listings = loading ? [] : result?.listings ?? []
  const error = loading ? '' : result?.error ?? ''

  useEffect(() => {
    const params = new URLSearchParams(searchParams)
    if (category !== 'All stays') params.set('propertyType', category)
    else params.delete('propertyType')
    const controller = new AbortController()
    api.listings(params, controller.signal)
      .then((items) => setResult({ key: queryKey, listings: items, error: '' }))
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === 'AbortError') return
        setResult({
          key: queryKey,
          listings: [],
          error: cause instanceof ApiError ? cause.message : 'We could not load stays. Check your connection and try again.',
        })
      })
    return () => controller.abort()
  }, [searchParams, category, queryKey])

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = new URLSearchParams()
    if (city.trim()) next.set('city', city.trim())
    if (checkIn) next.set('checkIn', checkIn)
    if (checkOut) next.set('checkOut', checkOut)
    if (guests) next.set('guests', guests)
    if (maxPrice) next.set('maxPrice', maxPrice)
    setSearchParams(next)
  }

  return (
    <>
      <form className="search-bar" onSubmit={submitSearch}>
        <label className="search-field destination-field">
          <span>Where</span>
          <input value={city} onChange={(event) => setCity(event.target.value)} placeholder="Search destinations" />
        </label>
        <label className="search-field">
          <span>Check in</span>
          <input type="date" value={checkIn} onChange={(event) => setCheckIn(event.target.value)} />
        </label>
        <label className="search-field">
          <span>Check out</span>
          <input type="date" value={checkOut} onChange={(event) => setCheckOut(event.target.value)} />
        </label>
        <label className="search-field guests-field">
          <span>Guests</span>
          <input type="number" min="1" max="30" value={guests} onChange={(event) => setGuests(event.target.value)} />
        </label>
        <label className="search-field price-field">
          <span>Max / night</span>
          <input type="number" min="1" placeholder="Any price" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} />
        </label>
        <button className="search-submit" type="submit" aria-label="Search stays"><Search size={20} /></button>
      </form>

      <main className="page-shell">
        <section className="category-row" aria-label="Stay categories">
          <div className="category-list">
            {categories.map((item) => (
              <button key={item} type="button" className={`category-button ${category === item ? 'active' : ''}`} onClick={() => setCategory(item)}>
                <span className="category-icon">{item === 'All stays' ? '✦' : '⌂'}</span>
                {item}
              </button>
            ))}
          </div>
          <button type="button" className={`outline-button map-toggle ${showMap ? 'active' : ''}`} onClick={() => setShowMap(!showMap)}>
            {showMap ? 'Hide map' : 'Show map'}
          </button>
        </section>

        <div className={showMap ? 'results-layout with-map' : 'results-layout'}>
          <section aria-label="Available stays">
            <div className="results-title">
              <div><p className="eyebrow">STAYS FOR YOUR NEXT STORY</p><h1>Find a place to land.</h1></div>
              <span>{loading ? 'Searching…' : `${listings.length} ${listings.length === 1 ? 'stay' : 'stays'}`}</span>
            </div>
            {loading ? (
              <div className="listing-grid" aria-label="Loading stays">{Array.from({ length: 6 }, (_, index) => <div className="listing-skeleton" key={index} />)}</div>
            ) : error ? (
              <div className="state-card error-state"><h2>Could not load stays</h2><p>{error}</p><button className="primary-button" onClick={() => setRetryCount((count) => count + 1)}>Try again</button></div>
            ) : listings.length ? (
              <div className="listing-grid">{listings.map((listing) => <ListingCard key={listing._id} listing={listing} />)}</div>
            ) : (
              <div className="state-card"><span className="state-icon">⌂</span><h2>No stays found just yet</h2><p>Try another destination or clear a filter. New homes are added by hosts all the time.</p></div>
            )}
          </section>
          {showMap && <MapPanel listings={listings} />}
        </div>
      </main>
    </>
  )
}
