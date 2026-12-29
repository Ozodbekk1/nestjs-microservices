# Ticket Booking / Flash Sale System — Plan

An event-driven **Ticket Booking / Flash Sale** system built on this **NestJS + RabbitMQ** monorepo to learn core RabbitMQ concepts in practice.

## Architecture

```text
Client / Load Tester
       │
       ▼
  api-gateway (:8080)
  ├── GET  /events
  ├── GET  /events/:id
  ├── POST /tickets/reserve   ──► returns 202 Accepted + requestId
  ├── GET  /tickets/status/:requestId
  └── POST /tickets/pay
       │
       ├──► booking.requests.queue (single active consumer, durable, manual ACK, prefetch(1))
       │          │
       │          ▼
       │     booking-service (in-memory inventory & reservations)
       │          │
       │          ├──► reservation.expiry.queue (TTL queue, NO consumer)
       │          │           │  (TTL expires → DLX: reservation.dlx)
       │          │           ▼
       │          │    reservation.release.queue ──► booking-service
       │          │    (releases seats if still RESERVED; ignores if PAID)
       │          │
       │          └──► booking.events (exchange) ──► notifications-service
       │
       └──► payment.requests.queue (manual ACK)
                  │
                  ▼
             payments-service (checks idempotencyKey, simulates delay/failure)
                  │
                  ├──► payment.events.queue ──► booking-service
                  └──► booking.events (exchange) ──► notifications-service
```

---

## Constants (`packages/shared/src/constants.ts`)

```ts
export const DEFAULT_RABBITMQ_URL = "amqp://localhost:5672";

export const SERVICES = {
  ORDERS: "ORDERS_SERVICE",
  BOOKING: "BOOKING_SERVICE",
  PAYMENTS: "PAYMENTS_SERVICE",
  NOTIFICATIONS: "NOTIFICATIONS_SERVICE",
} as const;

export const EXCHANGES = {
  BOOKING_EVENTS: "booking.events", // topic or fanout exchange
  RESERVATION_DLX: "reservation.dlx", // dead-letter exchange for expiry
} as const;

export const QUEUES = {
  // Existing
  ORDERS: "orders_queue",
  NOTIFICATIONS: "notifications_queue",

  // Ticket Booking / Flash Sale
  BOOKING_REQUESTS: "booking.requests.queue", // single active consumer, durable, manual ACK
  RESERVATION_EXPIRY: "reservation.expiry.queue", // TTL queue, NO consumer, DLX -> RESERVATION_RELEASE
  RESERVATION_RELEASE: "reservation.release.queue", // consumes expired reservations
  PAYMENT_REQUESTS: "payment.requests.queue", // payment jobs
  PAYMENT_EVENTS: "payment.events.queue", // payment results back to booking-service
  DEAD_LETTER: "booking.dlq", // poison/failed messages after retries
} as const;

export const PATTERNS = {
  // Existing
  ORDER_CREATED: "order_created",
  GET_ORDERS: "get_orders",
  EMIT_DEMO: "emit_demo",
  SEND_DEMO: "send_demo",

  // Request-Response (send / @MessagePattern)
  GET_EVENTS: "events.list",
  GET_EVENT_BY_ID: "events.get_by_id",
  GET_RESERVATION_STATUS: "tickets.get_status",

  // Commands / Fire-and-Forget (emit / @EventPattern)
  RESERVE_TICKET: "ticket.reserve.requested",
  EXPIRE_RESERVATION: "reservation.expired",
  PAYMENT_REQUESTED: "payment.requested",

  // Domain Events
  TICKET_RESERVED: "ticket.reserved",
  TICKET_SOLD_OUT: "ticket.sold_out",
  TICKET_EXPIRED: "ticket.expired",
  PAYMENT_SUCCEEDED: "payment.succeeded",
  PAYMENT_FAILED: "payment.failed",
} as const;
```

---

## Payload Types (`packages/shared/src/types.ts`)

```ts
export type ReservationStatus =
  | "QUEUED"
  | "RESERVED"
  | "SOLD_OUT"
  | "PAID"
  | "EXPIRED"
  | "FAILED";

export interface ReserveTicketPayload {
  requestId: string;
  eventId: string;
  userId: string;
  quantity: number;
}

export interface Reservation {
  reservationId: string;
  requestId: string;
  eventId: string;
  userId: string;
  quantity: number;
  amount: number;
  status: ReservationStatus;
  expiresAt: string;
  createdAt: string;
}

export interface ExpireReservationPayload {
  reservationId: string;
  eventId: string;
  quantity: number;
}

export interface PaymentRequestPayload {
  idempotencyKey: string;
  reservationId: string;
  userId: string;
  amount: number;
}

export interface PaymentResultPayload {
  idempotencyKey: string;
  reservationId: string;
  status: "SUCCEEDED" | "FAILED";
  reason?: string;
  processedAt: string;
}

export interface BookingNotificationEvent {
  type:
    | "ticket.reserved"
    | "ticket.sold_out"
    | "ticket.expired"
    | "payment.succeeded"
    | "payment.failed";
  reservationId?: string;
  eventId: string;
  userId: string;
  message: string;
  timestamp: string;
}
```

---

## Services → Queues → Events

| Service | Listens on (Queue) | Handles (Pattern / Event) | Publishes to |
| --- | --- | --- | --- |
| **`api-gateway`** | HTTP `:8080` | `GET /events`, `GET /events/:id`, `POST /tickets/reserve`, `GET /tickets/status/:requestId`, `POST /tickets/pay` | `booking.requests.queue` (`ticket.reserve.requested`), `payment.requests.queue` (`payment.requested`) |
| **`booking-service`** | `booking.requests.queue` *(manual ACK, `prefetch(1)`)*<br>`reservation.release.queue`<br>`payment.events.queue` | `ticket.reserve.requested`<br>`reservation.expired`<br>`payment.succeeded` / `payment.failed`<br>`events.list`, `events.get_by_id`, `tickets.get_status` | `reservation.expiry.queue` *(with TTL)*<br>`notifications_queue` / `booking.events` exchange |
| **`payments-service`** | `payment.requests.queue` *(manual ACK)* | `payment.requested` *(checks `idempotencyKey`)* | `payment.events.queue` (`payment.succeeded` / `payment.failed`)<br>`notifications_queue` / `booking.events` exchange |
| **`notifications-service`** | `notifications_queue` | `ticket.reserved`, `ticket.sold_out`, `ticket.expired`, `payment.succeeded`, `payment.failed` | *(logs Email/SMS simulation)* |

---

## End-to-End Flow

1. **Reserve:** `POST /tickets/reserve` → `api-gateway` emits `ticket.reserve.requested` to `booking.requests.queue` → returns `202 Accepted` + `requestId`.
2. **Process (no oversell):** `booking-service` pulls one message at a time (`prefetch(1)`), checks `availableSeats`:
   - If enough → decrements seats, saves `RESERVED`, publishes to `reservation.expiry.queue` (with TTL), emits `ticket.reserved`.
   - If not enough → saves `SOLD_OUT`, emits `ticket.sold_out`.
3. **Auto-Expire:** Message sits in `reservation.expiry.queue` with **no consumer**. When TTL expires, RabbitMQ dead-letters it via `reservation.dlx` → `reservation.release.queue`. `booking-service` checks if status is still `RESERVED`:
   - If `RESERVED` → marks `EXPIRED` and returns the seats to `availableSeats`.
   - If `PAID` → ignores it (**idempotency**).
4. **Pay:** `POST /tickets/pay` → `api-gateway` emits `payment.requested` to `payment.requests.queue` → `payments-service` checks `idempotencyKey` → emits `payment.succeeded` or `payment.failed` to `payment.events.queue` → `booking-service` marks `PAID` (or releases seats on failure).

---

## Implementation Phases

- [ ] **Phase 1 — Shared Contracts & Core Queue**
  - Update `packages/shared/src/constants.ts`, `types.ts`, and rebuild `@repo/shared`
  - Seed in-memory `MOCK_EVENTS` in `booking-service`
  - Add `booking.requests.queue` with manual ACK + `prefetch(1)`
  - Add `GET /events`, `GET /events/:id`, `POST /tickets/reserve`, `GET /tickets/status/:requestId` on `api-gateway`
- [ ] **Phase 2 — Auto-Expiry (TTL + DLX)**
  - Declare `reservation.dlx`, `reservation.expiry.queue`, and `reservation.release.queue`
  - Handle `reservation.expired` idempotently in `booking-service`
- [ ] **Phase 3 — Payments & Idempotency**
  - Scaffold `apps/payments-service` and add to `docker-compose.yml`
  - Implement `idempotencyKey` deduplication and simulated delay/failure
  - Add `POST /tickets/pay` on `api-gateway`
- [ ] **Phase 4 — Notifications & Load Test**
  - Bind `notifications-service` to `booking.events` exchange
  - Run a concurrent load-test script (e.g., 500 requests for `evt_flash_50`) and verify `reservedCount === 50`

> Remember to rebuild `@repo/shared` (`yarn workspace @repo/shared build` or `tsc -p packages/shared/tsconfig.json`) whenever constants or types change.
