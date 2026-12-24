export type User = {
  id: string
  name: string
  email: string
  role: 'guest' | 'host'
}

export type Listing = {
  _id: string
  title: string
  description: string
  propertyType: string
  location: {
    city: string
    country: string
    address?: string
    coordinates: [number, number]
  }
  pricePerNight: number
  maxGuests: number
  amenities: string[]
  images: string[]
  host: User | string
  reviewSummary?: { average: number | null; count: number }
}

export type Booking = {
  _id: string
  listing: Listing
  checkIn: string
  checkOut: string
  guests: number
  totalPrice: number
  status: 'confirmed' | 'cancelled'
}

export type Review = {
  _id: string
  guest: Pick<User, 'id' | 'name'>
  rating: number
  comment: string
  createdAt: string
}
