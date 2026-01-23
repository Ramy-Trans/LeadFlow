# LeadFlowPro

A full-stack SaaS application for lead management and tracking.

## Features

- Lead tracking and management
- Appointment scheduling
- Form builder and management
- Dashboard analytics
- User authentication and authorization
- Subscription billing with Stripe
- Email and WhatsApp notifications

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Backend**: Node.js, Express, TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: JWT-based
- **Styling**: Tailwind CSS with shadcn/ui components
- **State Management**: TanStack Query (React Query)

## Project Structure

```
LeadFlowPro/
├── client/                 # React frontend
├── server/                 # Express backend
├── shared/                 # Shared types, schemas and routes
├── script/                 # Build scripts
├── dist/                   # Build output
├── package.json            # Root package.json for monorepo
└── ...
```

## Environment Variables

Create a `.env` file in the root directory:

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=your_jwt_secret_here
DATABASE_URL=your_database_url_here
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
STRIPE_STARTER_PRICE_ID=your_stripe_starter_price_id
STRIPE_PRO_PRICE_ID=your_stripe_pro_price_id
STRIPE_AGENCY_PRICE_ID=your_stripe_agency_price_id
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password
NOTIFY_FROM_EMAIL=LeadFlowPro <no-reply@leadflowpro.com>
```

## Development

```bash
# Install dependencies
npm install

# Run both client and server in development mode
npm run dev

# Or run them separately
npm run dev:server  # Runs only the backend
npm run dev:client  # Runs only the frontend
```

## Build

```bash
# Build the entire application
npm run build
```

## Deployment

The application is configured for deployment on Vercel:

1. The frontend is built to `dist/public`
2. The backend is bundled to `dist/index.cjs`
3. The `vercel.json` configures proper routing for both API and static files

The server automatically serves the built client in production mode.

## API Endpoints

The API is accessible at `/api/*` endpoints:

- `/api/auth/signup` - User registration
- `/api/auth/login` - User login
- `/api/auth/user` - Get authenticated user
- `/api/leads` - Lead management
- `/api/forms` - Form management
- `/api/appointments` - Appointment management
- `/api/billing/subscription` - Subscription info
- `/api/billing/checkout` - Create checkout session
- `/api/billing/webhook` - Stripe webhooks

## Database Schema

The database schema is defined in `shared/schema.ts` and managed with Drizzle ORM.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request