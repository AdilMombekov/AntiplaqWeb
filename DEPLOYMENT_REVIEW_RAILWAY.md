# Antiplaq Railway Deployment Review

## Scope

This document summarizes all changes made during Railway launch, incidents encountered, fixes applied, and remaining risks/checks.

## Files Changed

- `backend/Dockerfile`
- `backend/src/index.ts`
- `frontend/Dockerfile`
- `frontend/nginx.conf`
- `frontend/src/api/client.ts`
- `frontend/src/components/Header.tsx`
- `frontend/src/pages/Dashboard.tsx`

## What Was Changed And Why

### 1) Backend image build fix

**File:** `backend/Dockerfile`

- Changed build stage install from `npm ci --omit=dev` to `npm ci`.
- Reason: TypeScript compiler (`tsc`) is a dev dependency and was missing in Docker build stage.
- Symptom before fix: build failed with `sh: tsc: not found`.

### 2) Backend proxy compatibility on Railway

**File:** `backend/src/index.ts`

- Added `app.set('trust proxy', 1)`.
- Reason: Railway runs behind reverse proxy and `express-rate-limit` emitted validation errors for `X-Forwarded-For`.
- Symptom before fix: `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`.

### 3) Frontend runtime container adaptation for Railway

**File:** `frontend/Dockerfile`

- Replaced nginx runtime image with Node + `serve`.
- Start command changed to `serve -s dist -l ${PORT:-3000}`.
- Reason: Railway expects app to bind dynamic `$PORT`; static nginx config on `80` led to edge `502`.
- Symptom before fix: public frontend URL returned `Application failed to respond (502)`.

### 4) Frontend nginx proxy removal (unused in Railway setup)

**File:** `frontend/nginx.conf`

- Removed `/api` and `/uploads` reverse-proxy blocks.
- Reason: frontend now talks to backend directly via `VITE_API_URL`; runtime no longer uses nginx in container.

### 5) Safer auth redirect logic

**File:** `frontend/src/api/client.ts`

- Changed global 401 interceptor behavior:
  - Logout + redirect to `/login` only for explicit token errors:
    - `Недействительный токен авторизации`
    - `Токен авторизации не предоставлен`
- Reason: previously any 401 caused forced logout, including non-auth edge cases during user actions.

### 6) Crash protection for malformed localStorage user payload

**Files:**

- `frontend/src/components/Header.tsx`
- `frontend/src/pages/Dashboard.tsx`

- Wrapped `JSON.parse(localStorage.getItem('user'))` in `try/catch`.
- On parse failure, clear `token` and `user`.
- Reason: malformed localStorage value caused blank screen after auth transitions.

## Deployment Incidents And Resolutions

### Incident A: Root deployment from monorepo failed

- Cause: deploying repository root (`backend` + `frontend`) gave no recognized startup target.
- Resolution: deploy with path root targeting subdirectories (`backend`, `frontend`) using `--path-as-root`.

### Incident B: Backend build failed

- Error: `tsc: not found`.
- Root cause: dev deps omitted in build stage.
- Resolution: `backend/Dockerfile` build stage switched to full `npm ci`.

### Incident C: Frontend service crashed at startup

- Error: nginx upstream `backend` host not found.
- Root cause: static nginx upstream name invalid for Railway service networking in this setup.
- Resolution: removed nginx proxy reliance; frontend calls backend via absolute `VITE_API_URL`.

### Incident D: Frontend returned 502

- Error: edge `Application failed to respond`.
- Root cause: service not listening on Railway-provided `$PORT`.
- Resolution: switched runtime to `serve -l ${PORT:-3000}`.

### Incident E: Users were redirected to login unexpectedly

- Cause: global interceptor forced logout on any 401.
- Resolution: restrict logout to explicit invalid/missing token error responses.

### Incident F: Blank screen after register/login flow

- Cause: unguarded `JSON.parse` on localStorage payload.
- Resolution: safe parse with fallback cleanup.

## Environment/Service Notes

- Backend public URL: `https://antiplaq-production.up.railway.app`
- Frontend public URL: `https://antiplaq-frontend-production.up.railway.app`
- Frontend env variable used: `VITE_API_URL=https://antiplaq-production.up.railway.app/api`
- Backend env variable set for CORS: `FRONTEND_URL=https://antiplaq-frontend-production.up.railway.app`

## Residual Risks / Follow-ups

1. **Auth error matching by string**
   - Frontend logout now depends on exact backend Russian messages for token errors.
   - Recommended improvement: use structured error codes (`code: "AUTH_INVALID_TOKEN"`) instead of message text.

2. **Nginx config now informational only**
   - `frontend/nginx.conf` is not used by current runtime container.
   - Recommended: either remove file (and references) or keep with explicit comment that it is for local/docker-compose nginx mode only.

3. **Node `serve` instead of nginx**
   - Works for Railway dynamic port, but loses nginx-level tuning/caching/proxy behavior.
   - Recommended: if needed, switch to nginx with template-based dynamic `listen ${PORT}` entrypoint.

4. **No end-to-end browser automation run**
   - Deploy/build and endpoint checks passed, but full UI regression was not automated.
   - Recommended smoke tests:
     - register -> dashboard
     - login -> upload document
     - report open
     - logout/login repeat

## Quick Verification Checklist

- `GET /api/health` returns `status: ok`
- Frontend root URL returns HTTP 200
- Register a new user
- Login persists session after page refresh
- Upload TXT/PDF/DOCX/RTF and ensure no forced redirect to login

