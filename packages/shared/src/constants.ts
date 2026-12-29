export const DEFAULT_RABBITMQ_URL = "amqp://localhost:5672";

export const SERVICES = {
  ORDERS: "ORDERS_SERVICE",
  NOTIFICATIONS: "NOTIFICATIONS_SERVICE",
  BOOKING: "BOOKING_SERVICE",
  PAYMENT: "PAYMENT_SERVICE",
  EXTRACTOR: "EXTRACTOR_SERVICE",
  EMBEDDING: "EMBEDDING_SERVICE",
} as const;

export const QUEUES = {
  ORDERS: "orders_queue",
  NOTIFICATIONS: "notifications_queue",
  BOOKING: "booking_queue",
  BOOKING_REQUESTS: "booking.requests.queue",
  PAYMENT: "payments_queue",

  // Document -> Qdrant Pipeline
  DOCUMENTS_EXTRACT: "documents.extract.queue",
  DOCUMENTS_EMBED: "documents.embed.queue",
  DOCUMENTS_DLQ: "documents.dlq",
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

  // Document -> Qdrant Pipeline
  DOCUMENT_UPLOADED: "document.uploaded",
  DOCUMENT_CHUNKED: "document.chunked",
  DOCUMENT_READY: "document.ready",
  DOCUMENT_FAILED: "document.failed",
  DOCUMENT_STATUS_UPDATED: "document.status.updated",
  DOCUMENT_SEARCH: "document.search",
} as const;

export const EXCHANGES = {
  BOOKING_EVENTS: "booking.events", // topic or fanout exchange
  RESERVATION_DLX: "reservation.dlx", // dead-letter exchange for expiry

  // Document -> Qdrant Pipeline
  DOCUMENT_EVENTS: "documents.events",
  DOCUMENT_DLX: "documents.dlx",
} as const;
