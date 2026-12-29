export interface MockEvent {
  id: string;
  name: string;
  venue: string;
  date: string;
  totalSeats: number;
  availableSeats: number;
  price: number;
  reservationTtlSeconds: number;
}

export const MOCK_EVENTS: MockEvent[] = [
  {
    id: "evt_tiny_vip",
    name: "Acoustic Rooftop Session (VIP)",
    venue: "Skyline Lounge",
    date: "2027-01-15T19:00:00Z",
    totalSeats: 5,
    availableSeats: 5,
    price: 150,
    reservationTtlSeconds: 20, // fast TTL for easy manual expiry testing
  },
  {
    id: "evt_flash_50",
    name: "Midnight Electronic Flash Sale",
    venue: "Warehouse 9",
    date: "2027-02-01T22:00:00Z",
    totalSeats: 50,
    availableSeats: 50,
    price: 45,
    reservationTtlSeconds: 30, // great for 500-request load tests
  },
  {
    id: "evt_rock_200",
    name: "Neon Echoes World Tour",
    venue: "City Arena",
    date: "2027-02-20T20:00:00Z",
    totalSeats: 200,
    availableSeats: 200,
    price: 85,
    reservationTtlSeconds: 300, // 5 minutes
  },
  {
    id: "evt_comedy_25",
    name: "Late Night Stand-Up Special",
    venue: "Downtown Comedy Club",
    date: "2027-01-28T21:30:00Z",
    totalSeats: 25,
    availableSeats: 25,
    price: 30,
    reservationTtlSeconds: 120, // 2 minutes
  },
  {
    id: "evt_almost_gone",
    name: "Indie Vinyl Listening Night",
    venue: "Record Hall",
    date: "2027-02-05T18:30:00Z",
    totalSeats: 10,
    availableSeats: 2, // test last-ticket race conditions
    price: 20,
    reservationTtlSeconds: 30,
  },
  {
    id: "evt_sold_out",
    name: "Grand Symphony Opening",
    venue: "National Concert Hall",
    date: "2027-03-10T19:30:00Z",
    totalSeats: 100,
    availableSeats: 0, // test immediate SOLD_OUT handling
    price: 120,
    reservationTtlSeconds: 300,
  },
];
