# Creator Cards Microservice

A REST API microservice built on the R17 Node.js scaffold that lets creators publish shareable profile cards.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/creator-cards` | Create a creator card |
| `GET` | `/creator-cards/:slug` | Retrieve a card by slug |
| `DELETE` | `/creator-cards/:slug` | Delete a card by slug |

## Local Development

### 1. Copy environment config

```bash
cp .env.local.example .env
```

Edit `.env` and set `MONGODB_URI` as needed (default points to local Docker).

### 2. Start MongoDB via Docker

```bash
# MongoDB only (recommended for local dev — run the Node app natively):
docker compose up mongodb

# Full stack (MongoDB + Node app in Docker):
docker compose --profile full up
```

### 3. Install dependencies and run

```bash
npm install
node app.js
```

### Swapping to MongoDB Atlas

In your `.env`, replace the `MONGODB_URI` line:

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/creator_cards?retryWrites=true&w=majority
```

No other changes needed.

## Deployment (Render / Heroku)

Set the following environment variables on your platform:

| Variable | Value |
|----------|-------|
| `PORT` | Assigned by the platform |
| `MONGODB_URI` | Your MongoDB Atlas connection string |

The `Procfile` is configured for Heroku. Render will auto-detect `node app.js`.
