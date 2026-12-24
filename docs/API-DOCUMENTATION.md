# TypeMaster API Documentation

API base path: `/api/v1`. JSON endpoints return a `data` envelope on success and an `error` envelope on failure. The API uses credentialed CORS for the exact `FRONTEND_ORIGIN` configured by the backend.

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

Current error codes include `ROUTE_NOT_FOUND`, `VALIDATION_ERROR`, `INVALID_JSON`, `GUEST_CREDENTIAL_INVALID`, `GUEST_CREDENTIAL_EXPIRED`, `LESSON_LOCKED`, `LESSON_NOT_STARTED`, `INVALID_TYPING_INPUT`, `TYPING_PROMPT_NOT_FOUND`, `TYPING_RESULT_NOT_FOUND`, `INVALID_PROMPT_TYPE`, `PRACTICE_STAGE_LOCKED`, `INVALID_CUSTOM_TEXT`, `PRACTICE_SESSION_NOT_FOUND`, and `INTERNAL_SERVER_ERROR`. A general API rate limit and a stricter guest-route rate limit are enabled.

## Learning academy

All academy routes require the guest cookie. Lesson text is loaded from the backend's eight structured JSON files; the database stores course, stage, and lesson metadata plus guest progress.

### `GET /api/v1/courses`

Returns the seeded courses with all stages and lesson summaries, per-guest completion status, and calculated unlock state. The initial course has eight stages and ten lessons per stage.

### `GET /api/v1/courses/:courseId/stages`

Returns ordered stage summaries for one course, including unlock and completion counts.

### `GET /api/v1/stages/:stageId/lessons`

Returns the ordered lesson summaries for one stage, including locked, in-progress, or completed state.

### `GET /api/v1/lessons/:lessonId`

Returns the lesson metadata and JSON content. `sections` contains exactly `Learn`, `Practice`, and `Check`. Completion criteria are read from the database so they can be configured per lesson.

### `POST /api/v1/lessons/:lessonId/start`

Creates or refreshes the guest's in-progress record. A locked lesson returns `403 LESSON_LOCKED`.

### `POST /api/v1/lessons/:lessonId/complete`

Body:

```json
{ "typingTestResultId": "9d575df0-f7a8-44db-bf0a-fdcb44cb0b1e" }
```

The result must be a saved assessment for the same guest and lesson. The backend compares its recomputed accuracy, net WPM, and correct keystroke count with the lesson's configured criteria. A failed check remains in progress and can be retried.

## Typing results

### `GET /api/v1/typing-tests/prompt?type=PARAGRAPH`

Returns a server-owned `PARAGRAPH`, `QUOTE`, `NUMBERS`, `PUNCTUATION`, or `MIXED` prompt, its ID, the supported durations (`15`, `30`, `60`, and `120` seconds), and supported word counts (`10`, `25`, `50`, and `100`). Omit `type` to get a paragraph. Use `type=WORD_COUNT&wordCount=25` to get an exact-length word-count prompt. Custom text is entered in the frontend and sent only with its result.

### `POST /api/v1/typing-tests`

Accepts these `mode` values:

- `timed`: `testType` (`QUOTE`, `PARAGRAPH`, `CUSTOM`, `NUMBERS`, `PUNCTUATION`, or `MIXED`), `durationSeconds`, and either `promptId` or `customText`.
- `word-count`: `wordCount` and the matching word prompt ID.
- `assessment`: the Phase 2 `lessonId`.
- `practice`: `practiceSessionId` and the returned practice `targetText`.

All modes require `clientResultId` (UUID), `endReason`, `elapsedMs`, and ordered `inputEvents` (`character` or `backspace` with elapsed milliseconds). The server checks prompt/session ownership, passage length and completion, event order, event bounds, and timer expiry. It then recalculates the typing result. Custom passages and raw keystroke events are discarded after validation.

The saved result contains the test type, optional word count or duration, aggregate WPM/accuracy/error values, per-second net WPM samples, bigram intervals and accuracy flags, and per-expected-key correct/incorrect counts. Reusing a guest's `clientResultId` returns the existing result instead of creating a duplicate.

### `GET /api/v1/typing-tests/:resultId`

Returns the saved result, actual WPM samples, per-key and bigram data, and comparison with the previous best result of the same type.

### `GET /api/v1/typing-tests/history?limit=25&cursor=<result-id>`

Returns persistent results for the authenticated guest in newest-first order. `limit` is `1` to `100`; `nextCursor` is `null` when there are no more pages.

### `GET /api/v1/typing-tests/analysis`

Aggregates actual saved test, assessment, and practice data into weak expected keys, repeated key errors, slow bigrams (average interval at least 250 ms), low-accuracy bigrams, weak punctuation, and weak numeric keys. Legacy bigrams created before Phase 3 have unknown accuracy and are excluded from low-accuracy classification.

## Smart practice

### `GET /api/v1/practice/recommendations`

Returns the ordered `KEYS`, `COMBINATIONS`, `WORDS`, `SENTENCES`, and `ASSESSMENT` progression, lock/completion state, and data-derived analysis. With no saved results it recommends a clearly labeled starter drill and asks the guest to take a test to personalize later drills.

### `POST /api/v1/practice/sessions`

Start the next unlocked drill with `{ "stage": "KEYS" }`, or start custom practice with `{ "stage": "CUSTOM", "customText": "..." }`. The API returns the session ID and its generated target text. Custom text must contain 10 to 2,000 characters. The database stores a SHA-256 target hash and character count, not the passage.

Practice results use `POST /api/v1/typing-tests` with `mode=practice`, `practiceSessionId`, and `targetText`. A successful result completes the practice session.

### `GET /api/v1/practice/sessions?limit=25`

Returns recent persisted practice session summaries and result metrics; passage text and target hashes are omitted.

`Backspace`, Shift, navigation/control keys, pasted text, and composition text are not evaluated as character keystrokes. The browser sends only character and Backspace events for a completed test or assessment. Client event times are range-checked and monotonic; a fully adversarial client can still forge a complete event sequence, so results are suitable for guest learning records rather than high-stakes certification.

## Local CORS and cookie configuration

The default frontend origin is `http://localhost:5173`. For production services on different sites, use HTTPS and configure `COOKIE_SAME_SITE=none`; set `FRONTEND_ORIGIN` to one exact frontend origin. Do not expose database credentials in frontend environment variables.
