## Backend Hardening Summary

This document records the recent backend hardening changes and migration notes.

Key improvements
- FluentValidation added for request DTOs. Validators are under `VogueVeneerStore.Backend/Validators`.
- Global input sanitization using `SanitizeModelFilter` with `Ganss.XSS` to mitigate XSS.
- Structured request/response logging middleware (`RequestLoggingMiddleware`) and Serilog configured.
- Exception handling via `ExceptionMiddleware` (already present) enhanced to log structured errors.
- Refresh token persisted, rotated, revocable and a background `RefreshTokenCleanupService` cleans up expired tokens.
- Audit logging: `AuditLog` model records authentication actions (Register, Login, Refresh, Revoke).
- Role-based policies: `RequireAdmin` and `RequireManager` policies defined.
- Security headers via `SecurityHeadersMiddleware` and tightened CORS using `FRONTEND_ALLOWED_ORIGINS`.
- Redis-ready rate limiting middleware (`RedisRateLimitMiddleware`) using `StackExchange.Redis`; falls back to in-memory rate limiter.
- Health checks at `/health` and `/health/ready`.
- Serilog sinks configured (`Console`, `File`) and Seq support available via config.
- Database indexes added for common query patterns; migrations required to apply them.

Migration notes & next steps
- Run `dotnet ef migrations add Hardening2026` and `dotnet ef database update` to apply schema changes (indexes, RefreshToken, AuditLog).
- Set production secrets via environment variables: `JWT_SECRET`, `MISTRAL_API_KEY`, `REDIS_CONNECTIONSTRING`, `FRONTEND_ALLOWED_ORIGINS`, `ENABLE_SWAGGER` (optional).
- Configure Seq via `Seq:ServerUrl` and Serilog in production `appsettings.Production.json` or environment variables.
- Tune rate limits in config: `RateLimiting:RequestsPerWindow`, `RateLimiting:WindowSeconds`.

Risks & considerations
- CSP may need tuning for third-party scripts (analytics, payment SDKs). Adjust `Content-Security-Policy` accordingly.
- Redis must be provisioned for distributed rate limiting; fallback is in-memory RateLimiter.
- Removing old client AI usage required adding backend proxy and environment secrets.
