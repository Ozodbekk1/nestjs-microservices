export type ReservationStatus =
  "QUEUED" | "RESERVED" | "SOLD_OUT" | "PAID" | "EXPIRED" | "FAILED";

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

export interface CreateOrderPayload {
  product?: string;
  quantity?: number;
  price?: number;
}

export interface Order {
  id: string;
  product: string;
  quantity: number;
  price: number;
  createdAt: string;
}

export interface SendDemoResponse {
  service: string;
  received: Record<string, unknown>;
  timestamp: string;
}

export type DocumentStatus =
  | "QUEUED"
  | "EXTRACTING"
  | "EMBEDDING"
  | "READY"
  | "FAILED";

export interface DocumentUploadedPayload {
  documentId: string;
  fileName: string;
  filePath: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface DocumentChunk {
  index: number;
  text: string;
}

export interface DocumentChunkedPayload {
  documentId: string;
  fileName: string;
  chunks: DocumentChunk[];
}

export interface DocumentEventPayload {
  documentId: string;
  status: DocumentStatus;
  message?: string;
  chunkCount?: number;
  timestamp: string;
}

export interface DocumentSearchPayload {
  query: string;
  topK?: number;
}

export interface DocumentSearchResult {
  score: number;
  documentId: string;
  fileName: string;
  chunkIndex: number;
  text: string;
}

export interface DocumentRecord {
  documentId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  status: DocumentStatus;
  chunkCount?: number;
  message?: string;
  uploadedAt: string;
  updatedAt: string;
}
