# Authentication JWT Demo

This project is a beginner-friendly JWT authentication demo with a React client and an Express server.

It shows:
- login with email and password
- access token based API requests
- refresh token rotation
- logout
- CSRF header validation
- Redis-based refresh token storage
- a protected products API

## Project Structure

```text
Authentication-jwt/
├── jwt-auth-client/   # React + Vite frontend
└── jwt-auth-server/   # Express backend
```

## Tech Stack

### Client
- React
- Vite
- Axios
- React Router

### Server
- Express
- JSON Web Token (`jsonwebtoken`)
- `bcrypt` for password hashing
- `cookie-parser`
- `cors`
- Redis

## What This Project Demonstrates

### Authentication Flow
1. User logs in with email and password.
2. Server verifies the password with `bcrypt.compare()`.
3. Server sends:
   - a short-lived `accessToken` in the response body
   - a `refreshToken` in an `httpOnly` cookie
   - a `csrfToken` in a readable cookie
4. Client stores the access token only in memory.
5. Client sends the access token in the `Authorization` header for protected APIs.
6. If the access token expires, the client calls `/auth/refresh-token`.
7. Server validates the refresh token from the cookie, rotates it, and returns a new access token.

## End-to-End Workflow

![End-to-end auth workflow](./docs/auth-flow.svg)

## Detailed Token Flow Diagram

![Detailed token flow](./docs/token-flow-detailed.svg)

### How To Read This Diagram

- `User / UI` is what the user clicks and sees on the React pages.
- `Browser` is where cookies live and where the access token is kept in memory.
- `Express API` is your backend that creates and verifies tokens.
- `Redis` stores refresh tokens so the backend can rotate and revoke them.

### Detailed Flow By Token Type

#### Access Token Detailed Flow
1. Backend creates the access token after login.
2. Backend sends it in the JSON response body.
3. Client stores it only in memory through `setAccessToken(...)`.
4. Axios attaches it as `Authorization: Bearer <token>`.
5. Backend validates it in `verifyToken` for protected routes.
6. If it expires, the protected API returns `401`.
7. After refresh succeeds, the old access token is replaced in memory with the new one.

#### Refresh Token Detailed Flow
1. Backend creates the refresh token at login.
2. Backend stores it in Redis with a TTL of 7 days.
3. Backend sends it as an `httpOnly` cookie to the browser.
4. Browser automatically includes that cookie in later requests because `withCredentials: true` is enabled in Axios.
5. Frontend JavaScript cannot read this cookie.
6. On `/auth/refresh-token`, backend checks:
   - the cookie exists
   - the JWT signature is valid
   - the token exists in Redis
7. If refresh succeeds, backend rotates it:
   - deletes the old Redis key
   - creates a new refresh token
   - stores the new refresh token in Redis
   - sends the new refresh cookie

#### CSRF Token Detailed Flow
1. Backend creates a CSRF token at login.
2. Backend sends it as a readable cookie named `csrfToken`.
3. Frontend reads it from `document.cookie`.
4. Axios adds it to `x-csrf-token`.
5. Backend compares:
   - cookie: `req.cookies.csrfToken`
   - header: `req.get("x-csrf-token")`
6. If they do not match, backend rejects the request.
7. This protects cookie-based routes like refresh and logout from forged cross-site requests.

### Token Flow Summary

#### Access Token
- Created by the backend after successful login.
- Sent back to the UI in the login response body.
- Stored only in client memory, not in `localStorage`.
- Sent by Axios in the `Authorization: Bearer <token>` header.
- Used for protected APIs like `/auth/products`.
- Replaced with a new access token when refresh happens.

#### Refresh Token
- Created by the backend during login.
- Stored in the browser as an `httpOnly` cookie.
- Also stored in Redis on the backend as `refresh:<token>`.
- Not readable from frontend JavaScript.
- Used only when the access token expires.
- Rotated on `/auth/refresh-token`, which means:
  - old refresh token is deleted from Redis
  - new refresh token is created
  - new refresh token cookie is sent back

#### CSRF Token
- Created by the backend during login.
- Stored in the browser as a normal cookie named `csrfToken`.
- Read by the frontend from `document.cookie`.
- Sent by Axios in the `x-csrf-token` header.
- Validated by the backend by comparing:
  - `req.cookies.csrfToken`
  - `req.get("x-csrf-token")`

### End-to-End Request Sequence

1. User enters email and password on the login page.
2. Client sends `POST /auth/login`.
3. Backend verifies password with `bcrypt`.
4. Backend creates:
   - `accessToken`
   - `refreshToken`
   - `csrfToken`
5. Backend:
   - returns `accessToken` in JSON
   - sets `refreshToken` cookie
   - sets `csrfToken` cookie
   - stores refresh token in Redis
6. Client stores the `accessToken` in memory through `setAccessToken(...)`.
7. User clicks `View Products`.
8. Client sends `GET /auth/products` with:
   - `Authorization: Bearer <accessToken>`
   - `x-csrf-token: <csrfToken>` when available from the cookie
9. Backend verifies the access token and returns products.
10. If the access token expires, Axios gets a `401`.
11. Axios automatically sends `POST /auth/refresh-token`.
12. Backend checks:
   - refresh token cookie exists
   - CSRF cookie matches CSRF header
   - refresh token exists in Redis
13. Backend rotates the refresh token and returns a new access token.
14. Client retries the original request with the new access token.

### Why This Is Safer Than Storing JWT in Local Storage

- `accessToken` is not persisted in `localStorage`, so it is harder to steal through XSS.
- `refreshToken` is in an `httpOnly` cookie, so browser JavaScript cannot read it.
- `csrfToken` protects cookie-based refresh and logout routes from forged cross-site requests.
- Redis gives the backend control to revoke refresh tokens on logout and rotation.

### Security Improvements Added
- Passwords are hashed with `bcrypt`
- Refresh token is stored in Redis instead of memory
- Refresh token is stored in an `httpOnly` cookie
- Access token is not stored in `localStorage`
- CSRF protection is added using a cookie + `x-csrf-token` header check
- Protected API route uses JWT middleware

## Important Files

### Client
- [jwt-auth-client/src/main.jsx](/Users/manendrarawat/Desktop/manendra/interview-projects/Authentication-jwt/jwt-auth-client/src/main.jsx:1)
  Bootstraps the React app and loads global CSS.

- [jwt-auth-client/src/App.jsx](/Users/manendrarawat/Desktop/manendra/interview-projects/Authentication-jwt/jwt-auth-client/src/App.jsx:1)
  Handles route protection for `/` and `/dashboard`.

- [jwt-auth-client/src/AuthContext.jsx](/Users/manendrarawat/Desktop/manendra/interview-projects/Authentication-jwt/jwt-auth-client/src/AuthContext.jsx:1)
  Restores the session on app startup by calling `/auth/refresh-token`.

- [jwt-auth-client/src/api.js](/Users/manendrarawat/Desktop/manendra/interview-projects/Authentication-jwt/jwt-auth-client/src/api.js:1)
  Axios instance that:
  - attaches `Authorization: Bearer <token>`
  - attaches `x-csrf-token`
  - refreshes the access token on `401`

- [jwt-auth-client/src/Login.jsx](/Users/manendrarawat/Desktop/manendra/interview-projects/Authentication-jwt/jwt-auth-client/src/Login.jsx:1)
  Login screen.

- [jwt-auth-client/src/Dashboard.jsx](/Users/manendrarawat/Desktop/manendra/interview-projects/Authentication-jwt/jwt-auth-client/src/Dashboard.jsx:1)
  Dashboard screen with:
  - logout
  - fetch protected products list

### Server
- [jwt-auth-server/index.js](/Users/manendrarawat/Desktop/manendra/interview-projects/Authentication-jwt/jwt-auth-server/index.js:1)
  Starts Express, configures CORS/cookies, and connects to Redis.

- [jwt-auth-server/routes/authRoutes.js](/Users/manendrarawat/Desktop/manendra/interview-projects/Authentication-jwt/jwt-auth-server/routes/authRoutes.js:1)
  Main authentication routes:
  - `/auth/login`
  - `/auth/refresh-token`
  - `/auth/logout`
  - `/auth/products`

- [jwt-auth-server/middleware/verifyToken.js](/Users/manendrarawat/Desktop/manendra/interview-projects/Authentication-jwt/jwt-auth-server/middleware/verifyToken.js:1)
  Verifies access tokens for protected routes.

- [jwt-auth-server/lib/redis.js](/Users/manendrarawat/Desktop/manendra/interview-projects/Authentication-jwt/jwt-auth-server/lib/redis.js:1)
  Redis client setup.

- [jwt-auth-server/.env](/Users/manendrarawat/Desktop/manendra/interview-projects/Authentication-jwt/jwt-auth-server/.env:1)
  Environment variables.

## Demo User

Use this test account:

- email: `demo@example.com`
- password: `password123`

## Setup Instructions

## 1. Install dependencies

### Server

```bash
cd jwt-auth-server
npm install
```

### Client

```bash
cd jwt-auth-client
npm install
```

## 2. Start Redis

If Redis is not installed yet on macOS:

```bash
brew install redis
```

Start Redis:

```bash
brew services start redis
```

Or run it in the current terminal:

```bash
redis-server
```

Check that Redis is running:

```bash
redis-cli ping
```

Expected result:

```bash
PONG
```

## 3. Check server environment variables

Inside `jwt-auth-server/.env`:

```env
PORT=5000
ACCESS_TOKEN_SECRET=myaccesssecret
REFRESH_TOKEN_SECRET=myrefreshsecret
REDIS_URL=redis://127.0.0.1:6379
```

## 4. Start the backend

```bash
cd jwt-auth-server
npm run dev
```

## 5. Start the frontend

```bash
cd jwt-auth-client
npm run dev
```

Open the frontend URL shown by Vite, usually:

```text
http://localhost:5173
```

## API Endpoints

### `POST /auth/login`

Logs in the user.

Request body:

```json
{
  "email": "demo@example.com",
  "password": "password123"
}
```

Response:
- returns `accessToken`
- sets `refreshToken` cookie
- sets `csrfToken` cookie

### `POST /auth/refresh-token`

Used when access token expires.

Server:
- reads `refreshToken` cookie
- validates CSRF header
- checks token in Redis
- rotates refresh token
- returns new access token

### `POST /auth/logout`

Logs out the user.

Server:
- deletes refresh token from Redis
- clears cookies

### `GET /auth/products`

Protected route.

Requires:
- valid `Authorization` header with access token

Returns a list of demo products.

## How the Client Handles Tokens

### Access Token
- stored only in memory
- sent in `Authorization` header
- refreshed automatically when expired

### Refresh Token
- stored in `httpOnly` cookie
- not accessible from JavaScript
- saved in Redis on the backend

### CSRF Token
- stored in normal cookie
- client reads it and sends `x-csrf-token`
- server compares header and cookie

## Redis Usage in This Project

Refresh tokens are stored in Redis with keys like:

```text
refresh:<refresh-token>
```

Useful Redis commands:

```bash
redis-cli KEYS 'refresh:*'
redis-cli GET 'refresh:<token>'
redis-cli TTL 'refresh:<token>'
redis-cli DEL 'refresh:<token>'
```

## Beginner Testing Flow

1. Start Redis.
2. Start backend.
3. Start frontend.
4. Login with the demo user.
5. Open dashboard.
6. Click `View Products`.
7. Click `Logout`.

What to observe:
- login returns access token
- cookies are set in browser
- products API requires access token
- logout removes the server-side refresh token

## Common Issues

### CORS error on login
Make sure the frontend is running on an allowed origin from `jwt-auth-server/index.js`.

### Redis connection error
Make sure Redis is running and `REDIS_URL` is correct.

### Login fails
Use the seeded demo credentials exactly:
- `demo@example.com`
- `password123`

### Styles are not loading
Make sure [jwt-auth-client/src/main.jsx](/Users/manendrarawat/Desktop/manendra/interview-projects/Authentication-jwt/jwt-auth-client/src/main.jsx:1) imports `./style.css`.

## Current Limitations

This is still a demo project. It is better than the original basic version, but not fully production-ready yet.

Some remaining improvements would be:
- move users to a real database
- add user registration validation
- add structured error handling
- hash or use `jti` for refresh token storage keys
- add proper logging
- add tests
- add rate limiting
- use stronger production secrets
- move CSRF middleware into separate reusable middleware

## Summary

This project now demonstrates a much stronger auth flow than a basic JWT demo:
- hashed passwords
- in-memory access token
- refresh token cookie
- CSRF protection
- Redis-backed refresh token storage
- protected frontend routing
- protected backend APIs

It is a good learning project for understanding how modern token-based auth can be structured across client and server.
