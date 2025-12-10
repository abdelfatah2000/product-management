# Product Management API

A comprehensive RESTful API for product management built with Node.js, Express, TypeScript, and PostgreSQL. Features authentication, authorization, localization, rate limiting, and full CRUD operations for products.

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js 5
- **Language**: TypeScript
- **Database**: PostgreSQL
- **ORM**: Sequelize
- **Authentication**: JWT (jsonwebtoken)
- **Validation**: Joi
- **Documentation**: Swagger/OpenAPI
- **Internationalization**: i18next
- **Rate Limiting**: express-rate-limit
- **Password Hashing**: bcryptjs
- **Logging**: Winston

## Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd "Product task"
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create `.env.development` file in the root directory:
   ```env
   NODE_ENV=development
   PORT=3000
   
   # Database Configuration
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=your_db_user
   DB_PASSWORD=your_db_password
   DB_NAME=your_db_name
   
   # JWT Configuration
   JWT_ACCESS_SECRET=your-access-secret-min-32-characters-long
   JWT_REFRESH_SECRET=your-refresh-secret-min-32-characters-long
   JWT_ACCESS_EXPIRY=1d
   JWT_REFRESH_EXPIRY=7d
   
   # API Key
   API_KEY=your-secret-api-key
   ```

4. **Run database migrations**
   ```bash
   npm run migrate
   ```

5. **Seed admin user**
   ```bash
   npm run seed
   ```

   This creates an admin user with:
   - Email: `admin@gmail.com`
   - Password: `password123`
   - Role: `admin`

6. **Start the development server**
   ```bash
   npm run start:dev
   ```

   The server will start on `http://localhost:3000`

## API Documentation

Once the server is running, access the interactive API documentation at:
- **Swagger UI**: `http://localhost:3000/api-docs`

## Project Structure

```
src/
├── config/           # Configuration files
│   ├── database.js   # Sequelize CLI config
│   ├── db.ts         # Database connection
│   ├── env.validation.ts  # Environment validation
│   ├── i18n.ts       # Internationalization setup
│   └── swagger.ts    # Swagger configuration
├── controllers/      # Request handlers
│   ├── auth.controller.ts
│   ├── product.controller.ts
│   └── user.controller.ts
├── enums/           # TypeScript enums
│   ├── language.enum.ts
│   ├── product-type.enum.ts
│   └── roles.enum.ts
├── locales/         # Translation files
│   ├── ar/          # Arabic translations
│   └── en/          # English translations
├── middleware/       # Express middleware
│   ├── apiKey.ts    # API key validation
│   ├── auth.ts      # JWT authentication
│   ├── errorHandler.ts  # Error handling
│   ├── rateLimiter.ts   # Rate limiting
│   ├── requestLogger.ts # Request logging
│   └── validator.ts     # Request validation
├── migrations/       # Database migrations
├── models/          # Sequelize models
│   ├── product.model.ts
│   └── user.model.ts
├── routes/          # API routes
│   ├── auth.route.ts
│   ├── product.route.ts
│   └── user.route.ts
├── seeders/         # Database seeders
├── types/           # TypeScript type definitions
├── utils/           # Utility functions
│   ├── asyncHandler.ts
│   ├── jwt.ts
│   └── logger.ts    # Winston logger
├── validators/      # Joi validation schemas
│   ├── auth.validator.ts
│   ├── product.validator.ts
│   └── user.validator.ts
└── app.ts           # Application entry point
```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh-token` - Refresh access token
- `POST /api/auth/logout` - Logout user (requires authentication)

### Users

- `POST /api/users/add-admin` - Add a new admin (Admin only)

### Products

- `POST /api/products` - Create a new product (Admin only)
- `GET /api/products` - Get all products with pagination and filters
- `GET /api/products/:id` - Get a single product
- `PUT /api/products/:id` - Update a product (Admin only)
- `DELETE /api/products/:id` - Delete a product (Admin only)
- `GET /api/products/stats` - Get product statistics (Admin only)

## Authentication

All API requests require:

1. **API Key** (required for all requests)
   - Header: `api-key: your-api-key`

2. **Bearer Token** (required for authenticated endpoints)
   - Header: `Authorization: Bearer your-jwt-token`

### Getting a Token

1. Login using `/api/auth/login` with your credentials
2. Copy the `accessToken` from the response
3. Use it in the `Authorization` header for subsequent requests

## Rate Limiting

- **General API**: 100 requests per 15 minutes per IP
- Applied to all `/api/*` routes

## Logging

The application uses Winston for logging:

- **Log Files**: Stored in `logs/` directory
  - `error.log` - Error level logs only
  - `combined.log` - All logs
- **Console Logging**: Enabled in development mode with colored output
- **Log Levels**: 
  - Production: `info` level
  - Development: `debug` level
- **Request Logging**: All HTTP requests are logged with method, URL, status code, duration, and IP
- **Error Logging**: All errors are logged with stack traces and request details

## Access Control

### Admin
- Can perform all operations
- Can view all products (public and private)
- Can create, update, and delete products
- Can access statistics

### User
- Can view only public products
- Cannot create, update, or delete products
- Cannot access statistics

## Product Schema

```typescript
{
  id: number                    // Auto-generated
  sku: string                   // Required, unique, 3-50 chars, alphanumeric
  name: string                  // Required, 3-200 chars, trimmed
  description?: string          // Optional, max 1000 chars
  category: string              // Required, 2-100 chars, trimmed
  type: "public" | "private"    // Required, case-sensitive
  price: number                 // Required, > 0, max 2 decimal places
  discountPrice?: number        // Optional, ≥ 0, must be < price
  quantity: number              // Required, ≥ 0, integer
  createdAt: Date               // Auto-generated
  updatedAt: Date               // Auto-generated
}
```

## Query Parameters (GET /api/products)

- `page` - Page number (default: 1, min: 1)
- `limit` - Items per page (default: 10, min: 1, max: 100)
- `category` - Filter by category (exact match)
- `type` - Filter by type ("public" or "private")
- `search` - Search in name, description, category, and SKU (case-insensitive)
- `sort` - Sort field: "name", "price", "quantity", "createdAt" (default: "createdAt")
- `order` - Sort order: "asc" or "desc" (default: "desc")
- `minPrice` - Minimum price filter
- `maxPrice` - Maximum price filter
- `disablePagination` - Boolean, if true returns all products

## Response Format

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {},
  "pagination": {}  // Only for paginated endpoints
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error message",
  "error": {
    "code": "ERROR_CODE",
    "details": {}
  }
}
```

## Internationalization

The API supports multiple languages via the `lang` header:
- `en` - English (default)
- `ar` - Arabic

Example:
```bash
curl -H "lang: ar" -H "api-key: your-key" http://localhost:3000/api/products
```

## Scripts

- `npm run start:dev` - Start development server
- `npm run build` - Build for production
- `npm run start:prod` - Start production server
- `npm run start:staging` - Start staging server
- `npm run migrate` - Run database migrations
- `npm run seed` - Seed database with initial data

## Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `NODE_ENV` | Environment (development/staging/production) | Yes | - |
| `PORT` | Server port | No | 3000 |
| `DB_HOST` | Database host | Yes | - |
| `DB_PORT` | Database port | No | 5432 |
| `DB_USER` | Database user | Yes | - |
| `DB_PASSWORD` | Database password | Yes | - |
| `DB_NAME` | Database name | Yes | - |
| `JWT_ACCESS_SECRET` | JWT access token secret (min 32 chars) | Yes | - |
| `JWT_REFRESH_SECRET` | JWT refresh token secret (min 32 chars) | Yes | - |
| `JWT_ACCESS_EXPIRY` | Access token expiry | No | 1d |
| `JWT_REFRESH_EXPIRY` | Refresh token expiry | No | 7d |
| `API_KEY` | API key for authentication | Yes | - |

## Error Codes

- `VALIDATION_ERROR` - Request validation failed
- `NOT_FOUND` - Resource not found
- `ALREADY_EXISTS` - Resource already exists
- `UNAUTHORIZED` - Authentication required
- `FORBIDDEN` - Insufficient permissions
- `TOKEN_EXPIRED` - JWT token expired
- `TOKEN_INVALID` - Invalid JWT token
- `API_KEY_REQUIRED` - API key missing
- `INVALID_API_KEY` - Invalid API key
- `RATE_LIMIT_EXCEEDED` - Too many requests
- `INTERNAL_SERVER_ERROR` - Server error

## Testing with Swagger UI

1. Navigate to `http://localhost:3000/api-docs`
2. Click "Authorize" button
3. Enter your API key in the `apiKeyAuth` field
4. Login using `/api/auth/login` endpoint
5. Copy the `accessToken` from response
6. Click "Authorize" again and enter the token in `bearerAuth` field
7. Tokens are persisted in browser localStorage

## Example Requests

### Register a User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -H "api-key: your-api-key" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'
```

### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -H "api-key: your-api-key" \
  -d '{
    "email": "admin@gmail.com",
    "password": "password123"
  }'
```

### Create Product (Admin)
```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "api-key: your-api-key" \
  -H "Authorization: Bearer your-access-token" \
  -d '{
    "sku": "LAPTOP-001",
    "name": "Gaming Laptop",
    "description": "High-performance gaming laptop",
    "category": "Electronics",
    "type": "public",
    "price": 1299.99,
    "discountPrice": 1099.99,
    "quantity": 50
  }'
```

### Get Products with Filters
```bash
curl -X GET "http://localhost:3000/api/products?page=1&limit=10&category=Electronics&type=public&search=laptop&sort=price&order=asc" \
  -H "api-key: your-api-key" \
  -H "Authorization: Bearer your-access-token"
```

## Nest Step
We can make name of product is JSONB that take name of product arabic and english and return name of product according to lang in header.
We can integrate Redis with rate limiter.

