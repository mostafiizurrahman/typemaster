# TypeMaster API Documentation

Phase 1 API base path: `/api/v1`. JSON endpoints return a `data` envelope on success and an `error` envelope on failure. The API uses credentialed CORS for the exact `FRONTEND_ORIGIN` configured by the backend.

## `GET /api/v1/health`

Checks that the API can execute a query against PostgreSQL.

**200 response**

```json
{
  "data": {
    "status": "ok",
    "database": "connected",
    "timestamp": "2026-12-24T00:00:00.000Z"
  }
}
```

If PostgreSQL is unavailable, the API returns HTTP 500 with `INTERNAL_SERVER_ERROR`.

## `POST /api/v1/guest`

Creates a guest identity when no valid guest cookie is present. If the request already has a valid guest cookie, the current guest is returned and its last-seen timestamp is refreshed. No request body is needed; `{}` is accepted.

The API sets the `typemaster_guest` cookie by default. The cookie name is configurable with `GUEST_COOKIE_NAME`. It is HttpOnly, path `/`, SameSite Lax by default, and Secure in production. Its lifetime is configured by `GUEST_CREDENTIAL_TTL_DAYS` (90 days by default).

**201 response — new guest**

```json
{
  "data": {
    "id": "8e297599-611d-40df-a70c-92255a25a558",
    "createdAt": "2026-12-24T00:00:00.000Z",
    "expiresAt": "2027-03-24T00:00:00.000Z"
  }
}
```

**200 response — returning guest**

Uses the same response shape and refreshes the cookie lifetime.

## `GET /api/v1/guest/me`

Returns the guest identified by the HttpOnly cookie. The frontend must send requests with credentials enabled.

**200 response** uses the guest shape shown above.

**401 response** for a missing, malformed, expired, or unknown credential:

```json
{
  "error": {
    "code": "GUEST_CREDENTIAL_INVALID",
    "message": "A valid guest session is required."
  }
}
```

Invalid and expired cookies are cleared. The frontend responds to a 401 by requesting a new guest session.

## Error format

```json
{
  "error": {
    "code": "ROUTE_NOT_FOUND",
    "message": "No route found for GET /api/v1/missing."
  }
}
```

Current error codes include `ROUTE_NOT_FOUND`, `VALIDATION_ERROR`, `INVALID_JSON`, `GUEST_CREDENTIAL_INVALID`, `GUEST_CREDENTIAL_EXPIRED`, and `INTERNAL_SERVER_ERROR`. A general API rate limit and a stricter guest-route rate limit are enabled.

## Local CORS and cookie configuration

The default frontend origin is `http://localhost:5173`. For production services on different sites, use HTTPS and configure `COOKIE_SAME_SITE=none`; set `FRONTEND_ORIGIN` to one exact frontend origin. Do not expose database credentials in frontend environment variables.
