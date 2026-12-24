# CSD Backend API Spec (auth and users)

> **Instruction for the agent:** each endpoint below ends with a `- [ ] Done` checkbox. As soon as you finish integrating an endpoint in the app, you **must** mark it as done by changing `- [ ] Done` to `- [x] Done` in this file. Don't skip this step and don't leave it for later. Leave the box unchecked for any endpoint you haven't finished.

This spec covers the CSD backend's auth and user endpoints for the mobile app.

Live schema: `GET {HOST}/api/schema/` (OpenAPI 3) and Swagger UI at `{HOST}/api/docs/`. If this file and the live schema disagree, the live schema is correct.

## Basics

| | |
|---|---|
| Base URL | `{HOST}/api/v1` |
| HTTP client | The built-in `fetch()` API only. Don't add external libraries (e.g. axios). |
| Request format | JSON (`Content-Type: application/json`) |
| Auth | JWT bearer token: `Authorization: Bearer <access>` |
| Trailing slash | **Required** on every path (`/auth/login/`, not `/auth/login`) |

Every endpoint requires a valid access token unless it is marked **Public**.

`fetch()` doesn't reject on HTTP errors such as `400` or `401`. It only rejects on network failures. Check `response.ok` or `response.status` and parse the JSON body for the error details.

### Tokens

| Token | Lifetime | Use |
|---|---|---|
| `access` | 15 minutes | Sent in the `Authorization` header on every request |
| `refresh` | 30 days | Only used to get a new token pair from `/auth/refresh/` |

Refresh tokens **rotate**. Each call to `/auth/refresh/` returns a new `refresh` token and blacklists the old one. The app must:

1. Store both tokens.
2. When a request fails with `401` and `"code": "token_not_valid"`, call `/auth/refresh/` once, **save both new tokens**, and retry the original request.
3. Allow only one refresh at a time. If several requests get a 401 together, they should wait for the same refresh call. Two parallel refreshes with the same token make the second fail, because the first one blacklisted it.
4. If the refresh itself fails with `401`, clear the tokens and send the user to the login screen.

### Error format

Validation errors (`400`) are keyed by field, and each field has a list of messages:

```json
{
  "email": ["A user with this email already exists."],
  "password": ["This password is too short. It must contain at least 8 characters."]
}
```

Errors that aren't about a field use `non_field_errors`. Auth and permission errors use `detail`:

```json
{ "detail": "Authentication credentials were not provided." }
```

For display, show the first message for each field next to that input. Don't hard-code message text; it can change.

| Status | Meaning |
|---|---|
| `400` | Validation error (see the field keys) |
| `401` | Missing, invalid or expired token, or wrong login credentials |
| `403` | Logged in, but not allowed (e.g. not an admin) |
| `404` | Not found |

### Pagination

List endpoints are paginated with 10 items per page; use `?page=N` to pick a page:

```json
{
  "count": 42,
  "next": "{HOST}/api/v1/users/?page=2",
  "previous": null,
  "results": [ ... ]
}
```

`next` and `previous` are full URLs, or `null` when there is no such page.

---

## Auth

### `POST /auth/signup/` (Public)

Creates an account and returns tokens, so the user is logged in straight away with no separate login call.

**Request**

```json
{
  "full_name": "Abhaya Raj Gautam",
  "email": "abhaya@example.com",
  "phone_number": "+977 98-1234 5678",
  "password": "a-strong-password"
}
```

| Field | Type | Required | Rules |
|---|---|---|---|
| `full_name` | string | yes | Max 300 characters, not blank. The last word becomes `last_name` and the rest becomes `first_name`. A single word becomes `first_name` with an empty `last_name`. |
| `email` | string | yes | Valid email that isn't already registered (the check ignores case). It is stored in lowercase. |
| `phone_number` | string | yes | Spaces and dashes are removed, then it must be 7 to 15 digits with an optional leading `+`. |
| `password` | string | yes | Django's default rules: at least 8 characters, not all digits, not a common password, not too similar to the name or email. |

**Response `201 Created`**

```json
{
  "id": 7,
  "first_name": "Abhaya Raj",
  "last_name": "Gautam",
  "email": "abhaya@example.com",
  "phone_number": "+9779812345678",
  "tokens": {
    "refresh": "<jwt>",
    "access": "<jwt>"
  }
}
```

**Errors:** `400`, keyed by `full_name`, `email`, `phone_number` or `password`.

This endpoint ignores any `Authorization` header, so an old token stored on the device can't make signup fail.

- [ ] Done

### `POST /auth/login/` (Public)

**Request**

```json
{
  "email": "abhaya@example.com",
  "password": "a-strong-password"
}
```

Trim the email and convert it to lowercase before sending it; signup stores emails in lowercase.

**Response `200 OK`**

```json
{
  "refresh": "<jwt>",
  "access": "<jwt>"
}
```

**Errors**

- `400`: a field is missing, e.g. `{"password": ["This field is required."]}`.
- `401`: wrong email or password, or the account is inactive:
  ```json
  { "detail": "No active account found with the given credentials" }
  ```

- [ ] Done

### `POST /auth/refresh/` (Public)

**Request**

```json
{ "refresh": "<jwt>" }
```

**Response `200 OK`**: a new pair. Replace **both** stored tokens.

```json
{
  "access": "<jwt>",
  "refresh": "<jwt>"
}
```

**Errors:** `401`, for an expired, invalid or already-used (blacklisted) refresh token:

```json
{ "detail": "Token is blacklisted", "code": "token_not_valid" }
```

When this happens, log the user out.

- [ ] Done

---

## Users (admin only)

These endpoints need a token for a **staff or superuser** account. A normal driver account gets `403`, and a request with no token gets `401`. The driver app probably doesn't need them; they are for an admin screen or tooling.

User object:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | |
| `full_name` | string | `first_name` and `last_name` joined with a space |
| `email` | string | |
| `phone_number` | string or null | |

### `GET /users/`

Lists active users, newest first, paginated.

**Response `200 OK`**

```json
{
  "count": 2,
  "next": null,
  "previous": null,
  "results": [
    { "id": 7, "full_name": "Abhaya Raj Gautam", "email": "abhaya@example.com", "phone_number": "+9779812345678" },
    { "id": 3, "full_name": "Sita Sharma", "email": "sita@example.com", "phone_number": null }
  ]
}
```

- [ ] Done

### `GET /users/{user_id}/`

Gets one active user.

**Response `200 OK`**

```json
{ "id": 7, "full_name": "Abhaya Raj Gautam", "email": "abhaya@example.com", "phone_number": "+9779812345678" }
```

**Errors:** `404` if the user doesn't exist or has been removed.

- [ ] Done
