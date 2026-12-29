# RabbitMQ NestJS Starter

A clean **NestJS + RabbitMQ** microservices monorepo built with **Turborepo**, a shared constants/types package (`@repo/shared`), and **Docker Compose** with hot-reload.

## Architecture

```text
Client (HTTP :8080)
       │
       ▼
  api-gateway (HTTP :8080)
       │
       ├──► RabbitMQ (orders_queue)        ──► orders-service (in-memory store)
       └──► RabbitMQ (notifications_queue) ──► notifications-service (event logger)

Shared package: packages/shared (@repo/shared) — service tokens, queue names, patterns, and types
```

### Workspaces

| Package | Type | Port / Queue | Description |
| --- | --- | --- | --- |
| `apps/api-gateway` | NestJS HTTP | Port `8080` | Public HTTP API gateway and RabbitMQ client (`ORDERS_SERVICE`, `NOTIFICATIONS_SERVICE`) |
| `apps/orders-service` | NestJS Microservice | `orders_queue` | Stores orders in memory and handles order/demo patterns |
| `apps/notifications-service` | NestJS Microservice | `notifications_queue` | Logs received order and demo events |
| `packages/shared` | Shared TS Library (`@repo/shared`) | — | Shared `SERVICES`, `QUEUES`, `PATTERNS`, and payload interfaces |
| `rabbitmq` (Docker) | `rabbitmq:3-management-alpine` | `5672` (AMQP), `15672` (UI) | Message broker + Management UI (`guest` / `guest`) |

## Messaging Patterns (`emit` vs `send`)

- **`emit` (`@EventPattern`)** — Fire-and-forget event publishing. The gateway publishes an event and returns immediately without waiting for a response.
- **`send` (`@MessagePattern`)** — Request-response messaging. The gateway sends a message and awaits the microservice's reply via `lastValueFrom(...pipe(timeout(5000)))`.

## Running with Docker Compose (Hot-Reload Enabled)

Each NestJS container mounts its local `./apps/<service>/src` directory and runs `nest start --watch`, so local edits automatically recompile and restart inside Docker.

```bash
# Build and start all services + RabbitMQ
docker compose up --build -d

# View logs
docker compose logs -f orders-service notifications-service

# Stop all containers
docker compose down
```

- **API Gateway**: `http://localhost:8080`
- **RabbitMQ Management UI**: `http://localhost:15672` (`guest` / `guest`)

## API Endpoints

### 1. `GET /`
Health / hello endpoint on the API Gateway.

```bash
curl http://localhost:8080/
```

### 2. `POST /create-order` (`emit` / `order_created`)
Emits `order_created` to both `orders-service` and `notifications-service`.

```bash
curl -X POST http://localhost:8080/create-order \
  -H "Content-Type: application/json" \
  -d '{"product":"Laptop","quantity":1,"price":1200}'
```

### 3. `GET /get-order` (`send` / `get_orders`)
Sends `get_orders` to `orders-service` and returns stored orders.

```bash
curl http://localhost:8080/get-order
```

### 4. `POST /emit` (`emit` / `emit_demo`)
Fire-and-forget demo event to both services.

```bash
curl -X POST http://localhost:8080/emit \
  -H "Content-Type: application/json" \
  -d '{"message":"hello emit"}'
```

### 5. `POST /send` (`send` / `send_demo`)
Request-response demo message to `orders-service`.

```bash
curl -X POST http://localhost:8080/send \
  -H "Content-Type: application/json" \
  -d '{"message":"hello send"}'
```

## Environment Variables

See [`.env.example`](./.env.example).

| Variable | Default (Local) | Docker Compose Value | Used By |
| --- | --- | --- | --- |
| `PORT` | `8080` | `8080` | `api-gateway` |
| `RABBITMQ_URL` | `amqp://localhost:5672` | `amqp://guest:guest@rabbitmq:5672` | All services |

## Local Development (Without Docker)

Make sure RabbitMQ is running on `localhost:5672`, then run:

```bash
yarn install
yarn build
yarn test
yarn dev
```

## License

MIT
