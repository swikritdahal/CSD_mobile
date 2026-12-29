# CSD Backend API Spec (auth, sounds, analyses and users)

> **Instruction for the agent:** each endpoint below ends with a `- [ ] Done` checkbox. As soon as you finish integrating an endpoint in the app, you **must** mark it as done by changing `- [ ] Done` to `- [x] Done` in this file. Don't skip this step and don't leave it for later. Leave the box unchecked for any endpoint you haven't finished.

This spec covers the CSD backend's auth, sound upload, analysis and user endpoints for the mobile app.

Live schema: `GET {HOST}/api/schema/` (OpenAPI 3) and Swagger UI at `{HOST}/api/docs/`. If this file and the live schema disagree, the live schema is correct.

## Basics

| | |
|---|---|
| Base URL | `{HOST}/api/v1` |
| HTTP client | The built-in `fetch()` API only. Don't add external libraries (e.g. axios). |
| Request format | JSON (`Content-Type: application/json`), except `POST /sounds/`, which takes `multipart/form-data` |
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
4. If the refresh itself fails with `401`, clear the tokens and carry on as a guest, with a "Your session ended" notice that links to the login screen. The app works without an account.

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

- [x] Done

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

- [x] Done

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

When this happens, the app clears the tokens (see [Tokens](#tokens)).

- [x] Done

---

## Sounds

### `POST /sounds/` (Public for now)

Uploads a recording, analyses it, and returns the sound with its finished analysis.

The analysis runs **during the request**, so there is nothing to poll. Keep the loading screen up until it responds; the AI step alone can take up to 60 seconds.

The endpoint currently accepts requests without a token, but this is temporary. Send the `Authorization` header anyway. An expired or invalid token still gets a `401`.

**Request**: `multipart/form-data`. JSON gets a `415`.

| Field | Type | Required | Rules |
|---|---|---|---|
| `sound` | file | yes | M4A, MP3 or WAV, 3 to 30 seconds, max 10 MB, and not silent. The server checks the actual contents, not the file extension. |
| `title` | string | no | Max 255 characters. Currently replaced by the title of the most likely cause. |
| `car` | integer | no | Id of one of the user's own cars. Leave it out for now: there is no endpoint for cars yet. |

```ts
import { File } from "expo-file-system";

const form = new FormData();
form.append("sound", new File(recording.uri));

await fetch(`${HOST}/api/v1/sounds/`, {
  method: "POST",
  headers: { Authorization: `Bearer ${access}` },
  body: form,
});
```

Don't set `Content-Type` yourself; `fetch()` adds it with the multipart boundary. React Native's `{ uri, name, type }` object doesn't work here: since SDK 58 the global `fetch()` is Expo's, which throws `Unsupported FormDataPart implementation` for it. On web, append a `Blob` instead.

**Response `201 Created`**

```json
{
  "id": 41,
  "title": "Loose heat shield",
  "car": null,
  "sound": "{HOST}/media/sounds/339d1f9e5af5441c81e5481541b48f28.m4a",
  "converted_sound": "{HOST}/media/converted_sounds/aed7fcad3ba3424db87806e345d2af22.wav",
  "analyses": [
    {
      "id": 13,
      "sound": 41,
      "status": 3,
      "category": null,
      "source": 1,
      "model_version": null,
      "description": { "category": "needs_attention", "description": { ... } },
      "created_at": "2026-12-29T14:15:36.776568+05:45"
    }
  ],
  "created_at": "2026-12-29T14:15:36.774427+05:45",
  "updated_at": "2026-12-29T14:15:36.774464+05:45"
}
```

- `analyses` holds one analysis. Its fields are described under [Analyses](#analyses), but `title` and `spectrogram` aren't included here. Use `analyses[0].id` with `GET /analyses/{analysis_id}/` to get them.
- The backend doesn't serve the `sound` and `converted_sound` URLs yet, so they return `404`. Play the local recording instead.

**Errors**

- `400`: keyed by field. The `sound` messages are written for the user, so show them as they are:
  ```json
  { "sound": ["Recording must be at least 3 seconds."] }
  ```
- `401`: the token sent is expired or invalid.
- `500`: the analysis failed, e.g. the AI service was unavailable. The body may not be JSON, so check `response.ok` before parsing it. Show a general "try again" message.

- [x] Done

---

## Analyses

Both endpoints need a token and return only the logged-in user's own analyses.

> **Not usable yet:** `POST /sounds/` doesn't save who uploaded the sound, so new uploads don't appear here, even when a token is sent. Until the backend fixes this, the list is empty and the detail returns `404`.

Analysis object:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | |
| `title` | string | The sound's title. Can be empty. |
| `sound` | integer | Id of the sound that was analysed |
| `status` | integer | `1` pending, `2` processing, `3` completed, `4` failed |
| `category` | integer or null | `1` healthy, `2` needs attention, `3` critical, `4` invalid. **Currently always `null`**; use `description.category` instead. |
| `source` | integer | `1` LLM, `2` custom model |
| `model_version` | string or null | |
| `description` | object or null | The result (below). `null` until the analysis completes. |
| `created_at` | string | ISO 8601 date and time with offset |
| `spectrogram` | object or null | **Detail endpoint only** (below). `null` until the analysis completes. |

An analysis whose request failed currently stays at status `2`, so don't wait for it to finish.

**`description`**

```json
{
  "category": "needs_attention",
  "description": {
    "most_likely_cause": {
      "title": "Loose heat shield",
      "description": "A light metallic rattle, like a loose panel vibrating.",
      "confidence": 0.52
    },
    "other_possibilities": [
      { "title": "Worn suspension part", "description": "A rattle over bumps can come from worn bushings.", "confidence": 0.38 }
    ],
    "explanation": "I heard a light, irregular metallic rattle.",
    "what_you_can_do": ["Ask the mechanic to check the heat shields."]
  }
}
```

- The result is nested: the cause is at `description.description.most_likely_cause`.
- `category` here is a string: `"healthy"`, `"needs_attention"`, `"critical"` or `"invalid"`.
- `confidence` goes from 0 to 1.
- `other_possibilities` (at most 3) and `what_you_can_do` can be empty.
- `invalid` means the recording couldn't be analysed. `most_likely_cause` then says why, with a confidence of 0. Ask the user to record again.
- An AI model writes this object and the backend doesn't validate it yet, so handle missing fields.

**`spectrogram`**

```json
{ "rows": 128, "cols": 251, "duration": 4.0, "data": "m4cAAAAA..." }
```

| Field | Type | Notes |
|---|---|---|
| `rows` | integer | Frequency bins. Row 0 is the lowest frequency. |
| `cols` | integer | Time frames, about 500 at most |
| `duration` | number | Seconds |
| `data` | string | Base64 of `rows * cols` bytes, one row after another |

Each byte is a loudness from 0 (80 dB below the loudest point, or quieter) to 255 (the loudest point). To convert it to the app's `SpectrogramData`:

```ts
const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
const values = Array.from({ length: rows }, (_, r) =>
  Array.from(bytes.subarray(r * cols, (r + 1) * cols), (b) => (b / 255) * 80 - 80),
);
const spectrogram = { values, minDb: -80, maxDb: 0, durationSec: duration };
```

### `GET /analyses/`

Lists the user's analyses, newest first, paginated. There is no `spectrogram` in the list, and no filtering by category or date.

**Response `200 OK`**

```json
{
  "count": 1,
  "next": null,
  "previous": null,
  "results": [
    {
      "id": 13,
      "title": "Loose heat shield",
      "sound": 41,
      "status": 3,
      "category": null,
      "source": 1,
      "model_version": null,
      "description": { "category": "needs_attention", "description": { ... } },
      "created_at": "2026-12-29T14:15:36.776568+05:45"
    }
  ]
}
```

**Errors:** `401`; `404` for a `page` that doesn't exist.

- [x] Done

### `GET /analyses/{analysis_id}/`

Gets one analysis.

**Response `200 OK`**: the same fields as a list item, plus `spectrogram`.

```json
{
  "id": 13,
  "title": "Loose heat shield",
  "sound": 41,
  "status": 3,
  "category": null,
  "source": 1,
  "model_version": null,
  "description": { "category": "needs_attention", "description": { ... } },
  "created_at": "2026-12-29T14:15:36.776568+05:45",
  "spectrogram": { "rows": 128, "cols": 251, "duration": 4.0, "data": "m4cAAAAA..." }
}
```

**Errors:** `401`; `404` if the analysis doesn't exist or belongs to someone else.

- [x] Done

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

---

## Reminder: pending backend changes

- [ ] **Save who uploaded a sound.** Until then, History is empty and an analysis can't be opened again. The app needs no change.
- [ ] **Return `spectrogram` in the `POST /sounds/` response.** Only the detail endpoint has it, and that needs an account, so guests never see one. The app already shows it if `analyses[0]` includes it.
- [ ] **Background analysis.** Once `POST /sounds/` answers before the analysis is done, the app has to poll, and guests need a way to read their own result.
- [ ] **Grace period for rotated refresh tokens (optional).** If the reply to `/auth/refresh/` is lost, the app still holds the old token, which is already blacklisted, so the user has to log in again. Accepting the old token for a short time (e.g. 30 seconds) after rotation prevents that. The app needs no change: it keeps the old token after a network failure and sends it again with the next request.
- [ ] **Logout endpoint** that blacklists the refresh token. Until then, logging out only clears the tokens on the device. The app change goes in `signOut()` in `src/services/auth.ts`.
- [ ] **Current user endpoint** (e.g. `GET /users/me/`). Login returns only tokens, so Home greets everyone with "Hi there,".
- [ ] **Password reset endpoint** for "Forgot password?", which does nothing yet.
- [ ] **Account deletion endpoint.** Apple requires it before the app is published. The screen gets its own PR.
