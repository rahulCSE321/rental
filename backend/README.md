# Rental Marketplace Backend

A robust Express.js backend API for the Rental Marketplace mobile application.

## Features

- 🔐 **Authentication** - JWT-based auth with refresh tokens
- 📦 **Listings** - Full CRUD with search, filtering, and nearby location
- 📅 **Rentals** - Booking management with status workflow
- 💬 **Messaging** - Real-time chat with Socket.io
- ⭐ **Reviews** - Rating system for listings and users
- 🔔 **Notifications** - Push notification ready
- 📁 **File Upload** - Image upload support

## Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Real-time**: Socket.io
- **Auth**: JWT with bcrypt
- **Validation**: express-validator

## Getting Started

### Prerequisites

- Node.js 18 or higher
- PostgreSQL database
- npm or yarn

### Installation

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create your environment file:
   ```bash
   cp .env.example .env
   ```

4. Update `.env` with your database credentials:
   ```
   DATABASE_URL=postgresql://user:password@localhost:5432/rental_marketplace
   JWT_SECRET=your-secret-key
   ```

5. Generate Prisma client:
   ```bash
   npm run db:generate
   ```

6. Run database migrations:
   ```bash
   npm run db:migrate
   ```

7. (Optional) Seed the database:
   ```bash
   npm run db:seed
   ```

8. Start the development server:
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout user

### Users
- `GET /api/users/:id` - Get user profile
- `PUT /api/users/profile` - Update profile
- `GET /api/users/:id/listings` - Get user's listings
- `GET /api/users/me/rentals` - Get user's rentals
- `GET /api/users/me/favorites` - Get user's favorites
- `POST /api/users/favorites/:listingId` - Add to favorites
- `DELETE /api/users/favorites/:listingId` - Remove from favorites

### Listings
- `GET /api/listings` - Get all listings (with filters)
- `GET /api/listings/search?q=` - Search listings
- `GET /api/listings/nearby?lat=&lng=` - Get nearby listings
- `GET /api/listings/:id` - Get listing details
- `POST /api/listings` - Create listing
- `PUT /api/listings/:id` - Update listing
- `DELETE /api/listings/:id` - Delete listing

### Rentals
- `POST /api/rentals` - Create rental request
- `GET /api/rentals` - Get user's rentals
- `GET /api/rentals/:id` - Get rental details
- `PATCH /api/rentals/:id/status` - Update rental status
- `POST /api/rentals/:id/cancel` - Cancel rental

### Messages
- `GET /api/messages/conversations` - Get conversations
- `POST /api/messages/conversations` - Create conversation
- `GET /api/messages/conversations/:id` - Get conversation with messages
- `POST /api/messages/conversations/:id/messages` - Send message
- `PATCH /api/messages/conversations/:id/read` - Mark as read

### Reviews
- `POST /api/reviews` - Create review
- `GET /api/reviews/listing/:listingId` - Get listing reviews
- `GET /api/reviews/user/:userId` - Get user reviews

### Categories
- `GET /api/categories` - Get all categories
- `GET /api/categories/:id` - Get category
- `GET /api/categories/:id/listings` - Get category listings

### Upload
- `POST /api/upload/image` - Upload single image
- `POST /api/upload/images` - Upload multiple images

## Project Structure

```
backend/
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── seed.ts            # Seed script
├── src/
│   ├── config/            # Configuration files
│   ├── controllers/       # Route handlers
│   ├── middleware/        # Express middleware
│   ├── routes/            # API routes
│   ├── services/          # Business logic
│   ├── socket/            # Socket.io handlers
│   ├── utils/             # Utility functions
│   ├── validators/        # Request validators
│   └── index.ts           # Entry point
├── .env.example           # Environment template
├── package.json
└── tsconfig.json
```

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run db:generate` - Generate Prisma client
- `npm run db:migrate` - Run migrations
- `npm run db:push` - Push schema to database
- `npm run db:studio` - Open Prisma Studio
- `npm run db:seed` - Seed the database

## Socket.io Events

### Client to Server
- `join:conversation` - Join a conversation room
- `leave:conversation` - Leave a conversation room
- `message:send` - Send a message
- `typing:start` - Start typing indicator
- `typing:stop` - Stop typing indicator

### Server to Client
- `message:new` - New message received
- `typing:start` - User started typing
- `typing:stop` - User stopped typing

## License

ISC
