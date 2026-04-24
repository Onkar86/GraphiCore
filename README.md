# GraphiCore — Design Marketplace Platform

A production-ready full-stack design marketplace and services platform.

## Tech Stack

| Layer      | Technology                |
|------------|---------------------------|
| Frontend   | Next.js 14 (App Router)   |
| Backend    | Node.js + Express         |
| Database   | MongoDB + Mongoose         |
| Auth       | JWT (Access + Refresh)    |
| Payments   | Razorpay                  |
| Storage    | AWS S3 (pre-signed URLs)  |
| State      | Zustand                   |

---

## Project Structure

```
project-1/
├── apps/
│   ├── api/                 ← Express backend
│   │   ├── src/
│   │   │   ├── config/      ← DB, S3, JWT config
│   │   │   ├── middleware/  ← Auth, error handler, rate limiter
│   │   │   ├── models/      ← User, Product, Order, Review, Category
│   │   │   ├── routes/      ← All route definitions
│   │   │   ├── controllers/ ← Business logic
│   │   │   ├── services/    ← Razorpay, S3 helpers
│   │   │   └── app.js       ← Express entry point
│   │   └── .env             ← ⚠️ Fill this in!
│   └── web/                 ← Next.js frontend
│       └── src/
│           ├── app/         ← App Router pages
│           ├── components/  ← Navbar, ProductCard, AuthProvider
│           ├── lib/         ← api.js, razorpay.js, upload.js
│           └── store/       ← Zustand auth store
└── package.json             ← Monorepo root
```

---

## Setup Instructions

### 1. Prerequisites

- Node.js 18+
- MongoDB running locally OR MongoDB Atlas URI
- AWS account with S3 bucket
- Razorpay account (test mode keys from dashboard)

### 2. Clone & Install

```bash
# From project root
npm install                      # installs root devDeps (concurrently)
cd apps/api && npm install       # backend deps
cd ../web  && npm install        # frontend deps (already done)
```

### 3. Configure Environment Variables

**Backend (`apps/api/.env`):**
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/graphicswale
ACCESS_TOKEN_SECRET=<generate: openssl rand -hex 32>
REFRESH_TOKEN_SECRET=<generate: openssl rand -hex 32>

AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=<your key>
AWS_SECRET_ACCESS_KEY=<your secret>
AWS_S3_BUCKET=<your bucket>

RAZORPAY_KEY_ID=rzp_test_xxxx
RAZORPAY_KEY_SECRET=<your razorpay secret>
RAZORPAY_WEBHOOK_SECRET=<set in razorpay dashboard>

CLIENT_URL=http://localhost:3000
```

**Frontend (`apps/web/.env.local`):**
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_xxxx
```

### 4. AWS S3 Configuration

1. Create an S3 bucket in `ap-south-1` (or your region)
2. Enable **CORS** on the bucket:
```json
[{
  "AllowedHeaders": ["*"],
  "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
  "AllowedOrigins": ["http://localhost:3000"],
  "ExposeHeaders": []
}]
```
3. Create an **IAM User** with `AmazonS3FullAccess` (or a custom policy limited to your bucket)
4. Use that user's Access Key and Secret in `.env`

### 5. Create Admin User

After starting the API, connect to MongoDB and manually set a user's role:
```js
// In mongosh / MongoDB Compass
use graphicswale
db.users.updateOne({ email: "admin@yourdomain.com" }, { $set: { role: "admin" } })
```

### 6. Run in Development

```bash
# From project root — starts both API (port 5000) and Web (port 3000)
npm run dev

# Or separately:
npm run dev:api   # → http://localhost:5000
npm run dev:web   # → http://localhost:3000
```

---

## Key API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | Public | Register (buyer/designer) |
| POST | `/api/auth/login` | Public | Login |
| POST | `/api/auth/refresh` | Public | Rotate token via cookie |
| GET | `/api/products` | Public | List products |
| GET | `/api/products/:id` | Public | Product detail |
| POST | `/api/products` | Designer | Create listing |
| POST | `/api/upload/presigned` | Auth | Get S3 upload URL |
| POST | `/api/orders` | Buyer | Create order |
| POST | `/api/orders/verify` | Buyer | Verify Razorpay payment |
| GET | `/api/orders/:id/download/:type` | Buyer | Secure file download |
| POST | `/api/orders/:id/deliver` | Designer | Upload delivery files |
| GET | `/api/admin/stats` | Admin | Dashboard stats |
| PUT | `/api/admin/products/:id/status` | Admin | Approve/reject product |

---

## Razorpay Test Cards

| Card | Number |
|------|--------|
| Visa (Success) | 4111 1111 1111 1111 |
| Rupay (Success) | 6070 0000 0000 0003 |
| Any CVV, any future expiry date |

---

## Platform Pages

| Route | Description |
|-------|-------------|
| `/` | Home page (hero, categories, how it works) |
| `/products` | Product listing with filters |
| `/products/:id` | Product detail + Razorpay checkout |
| `/login` | Login page |
| `/register` | Register (buyer/designer role picker) |
| `/dashboard/buyer/orders` | Buyer: orders, download, revisions |
| `/dashboard/designer/orders` | Designer: active orders, deliver files |
| `/admin` | Admin: stats dashboard |
| `/admin/products` | Admin: approve/reject listings |
| `/admin/users` | Admin: manage users |

---

## Security Notes

- JWT access tokens stored **in-memory** (Zustand), never in localStorage
- Refresh tokens stored in **HttpOnly cookies** — immune to XSS
- AWS credentials never reach the browser — only pre-signed URLs
- Razorpay signature verified on the **backend** before marking paid
- Rate limiting on all API routes (200 req/15min), stricter on auth (10/15min)

---

## Production Deployment Checklist

- [ ] Set `NODE_ENV=production` in API .env
- [ ] Use a real MongoDB Atlas URI
- [ ] Update `CLIENT_URL` in API .env to your production domain
- [ ] Add production domain to S3 CORS `AllowedOrigins`
- [ ] Add Razorpay live keys (after KYC verification)
- [ ] Deploy API to Railway / Render / EC2
- [ ] Deploy Web to Vercel (connect `apps/web`)
- [ ] Set up Razorpay Webhook URL in dashboard → `https://your-api.com/api/payments/webhook`
- [ ] Generate strong secrets: `openssl rand -hex 32`
