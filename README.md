# Matrimonial App

A full-stack matrimonial application (Spring Boot + React Native / Expo) covering all core matchmaking workflows:

- **Onboarding & Auth** — Splash & language selection (`en`, `hi`, `mr`, `ta`), Email/Password & **6-digit OTP** auth with consent and 18+ age validation, **"Profile Created For"** (`SELF`, `SON`, `DAUGHTER`, `BROTHER`, `SISTER`, `RELATIVE`), and stateless JWT security.
- **6-Step Profile Wizard & Preferences** — Structured profile creation with bio moderation (profanity + free-tier contact masking), up to 8 gallery photos, photo/contact privacy, and partner preferences with **strict filter** enforcement.
- **Discovery, Search & Detail** — Home feed carousels, paginated search with cross-DB ID/keyword matching and Relax Filters empty state, full profile detail with compatibility breakdown, Contact Reveal credit modal, and 1-click Biodata export (masked & watermarked).
- **Activity Hub & Real-Time 1-to-1 Chat** — Received/Accepted/Sent/Shortlisted/Visitors/Photo Requests tabs; `JdbcTemplate`-backed private WebSocket/STOMP chat with live online/offline presence, `SENT` → `DELIVERED` → `READ` receipts, icebreakers, scam-safety banner, sender attribution (*"Sent by Father"*), and block/report controls.
- **Family Co-Management, Trust, Settings & Plans** — Parent/sibling invite-code linking (`CM-XXXXXX`) with granular permissions, KYC verification (auto-purging raw ID files), DPDP Act consent logs & 30-day erasure SLA, "Found My Match" deactivation with success-story voucher (`MATCH-XXXXXX`), Safety Center & helpdesk tickets, Membership Plans (promo codes + 18% GST), and `/api/admin/**` moderation endpoints.

Detailed documentation:
- **[docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)** — Product Requirements & Screen Specification
- **[docs/PROJECT_DOC.md](docs/PROJECT_DOC.md)** — Architecture, Design Patterns, API Reference & Production Checklist

---

## Tech Stack

### Backend
- **Java 17** & **Spring Boot 3.2.5**
- **Spring Security** (Stateless JWT via `jjwt 0.12.3`, BCrypt)
- **Spring Data JPA** + **`JdbcTemplate` / `NamedParameterJdbcTemplate`** (single-query discovery & chat projections, cursor pagination)
- **Database:** H2 in-memory (default / `test` profile), MySQL 8 (`prod` profile; DDL reference in `src/main/resources/sql/chat_schema_reference.sql`)
- **Real-time Messaging:** Spring WebSocket / STOMP (SockJS enabled)
- **API Docs:** SpringDoc OpenAPI / Swagger UI (`2.5.0`)
- **Hexagonal Architecture (Ports & Adapters):** Inbound use-case ports (`domain/port/in/*`) and outbound driven ports (`domain/port/out/*`) verified by `HexagonalArchitectureTest`.
- **Tests:** 35 Cucumber BDD scenarios + 8 JUnit 5 architecture/integration tests (**43/43**)

### Frontend (`rn_app/`)
- **Expo ~51.0.0** / **React Native 0.74.0** / **React 18.2.0** (Web, Android, iOS)
- **Axios** + **AsyncStorage** + **React Navigation** (Bottom Tabs + Stack)
- **`@stomp/stompjs`** (`^7.5.0`) + **`sockjs-client`** (`^1.6.1`) for real-time chat, receipts, and presence
- Built-in **i18n** context (`en`, `hi`, `mr`, `ta`)

---

## Prerequisites

- **Java 17 (JDK 17)**
- **Maven 3.9+** (or IntelliJ's bundled Maven)
- **Node.js 18+** & **npm** (for `rn_app/`)

---

## Run & Stop the Application

### Backend (Spring Boot on `http://localhost:8080`)
From the repository root in PowerShell:
```powershell
mvn spring-boot:run
```
If `mvn` is not on your global `PATH` (using IntelliJ's bundled JDK & Maven):
```powershell
$env:JAVA_HOME = "C:\Program Files\JetBrains\IntelliJ IDEA Community Edition 2024.3.4.1\jbr"
$env:PATH = "C:\Program Files\JetBrains\IntelliJ IDEA Community Edition 2024.3.4.1\plugins\maven\lib\maven3\bin;$env:PATH"
mvn spring-boot:run
```
To run with the MySQL production profile:
```powershell
mvn spring-boot:run -Dspring-boot.run.profiles=prod
```
### Enabling SSL / HTTPS (Optional)

SSL is **disabled by default** (`http://localhost:8080`). All SSL settings are configurable via environment variables (see [`.env.example`](.env.example)):

| Env Variable | Default | Description |
|--------------|---------|-------------|
| `SSL_ENABLED` | `false` | Set to `true` to enable HTTPS |
| `SERVER_PORT` | `8080` | Use `8444` (or `443` in prod; `8443` may be used by Windows `System`) |
| `SSL_KEYSTORE_PATH` | `file:keystore/matrimonial.p12` | Path to PKCS12 keystore |
| `SSL_KEYSTORE_PASSWORD` | `changeit` | Keystore password |
| `SSL_KEYSTORE_TYPE` | `PKCS12` | Keystore format |
| `SSL_KEY_ALIAS` | `matrimonial` | Certificate alias |
| `SSL_PROTOCOLS` | `TLSv1.3,TLSv1.2` | Enabled TLS protocol versions |

#### 1. Local Development (Self-Signed Cert)
When `SSL_ENABLED=true` and `SSL_KEYSTORE_PATH` is not set, `DevSslBootstrap` automatically generates `keystore/matrimonial.p12` (`SAN=dns:localhost,ip:127.0.0.1`) on startup — no manual script needed.

**Start backend with HTTPS (PowerShell):**
```powershell
$env:SSL_ENABLED="true"; $env:SERVER_PORT="8444"; mvn spring-boot:run
```
**Or with `start-app.sh` (Bash / Git Bash):**
```bash
SSL_ENABLED=true SERVER_PORT=8444 ./start-app.sh
```

**Trust the dev certificate in your browser (avoids `ERR_CERT_AUTHORITY_INVALID`):**
- *Quick option:* Open `https://localhost:8444/api/public/health` once → click **Advanced → Proceed to localhost (unsafe)**.
- *Permanent option (Windows PowerShell):*
  ```powershell
  $kt = "C:\Program Files\JetBrains\IntelliJ IDEA Community Edition 2024.3.4.1\jbr\bin\keytool.exe"
  & $kt -exportcert -alias matrimonial -keystore keystore\matrimonial.p12 -storepass changeit -rfc -file keystore\matrimonial-dev.crt
  Import-Certificate -FilePath keystore\matrimonial-dev.crt -CertStoreLocation Cert:\CurrentUser\Root
  ```
  Click **Yes** on the confirmation dialog and restart your browser.

**Point the frontend (`rn_app/`) to HTTPS** by creating `rn_app/.env` (see [`rn_app/.env.example`](rn_app/.env.example)):
```env
EXPO_PUBLIC_API_BASE_URL=https://localhost:8444
EXPO_PUBLIC_WS_URL=https://localhost:8444/ws
```
Then restart `npm.cmd run web`.

#### 2. Production Setup (CA-Signed Cert)
- **Recommended:** Terminate TLS at a load balancer / reverse proxy (AWS ALB/ACM, Cloudflare, Caddy, or Nginx + Let's Encrypt) and run Spring Boot internally on HTTP (`SSL_ENABLED=false`, `SERVER_PORT=8080`).
- **Direct JVM TLS:** Obtain a CA-signed cert (e.g., Let's Encrypt), convert it to PKCS12, and pass the path/password via environment variables (never commit keystores or secrets):
  ```bash
  openssl pkcs12 -export -in fullchain.pem -inkey privkey.pem -out /etc/ssl/matrimonial.p12 -name matrimonial
  SSL_ENABLED=true SERVER_PORT=443 SSL_KEYSTORE_PATH=file:/etc/ssl/matrimonial.p12 SSL_KEYSTORE_PASSWORD=<secret> mvn spring-boot:run -Dspring-boot.run.profiles=prod
  ```
  Set `EXPO_PUBLIC_API_BASE_URL=https://api.yourdomain.com` and `EXPO_PUBLIC_WS_URL=https://api.yourdomain.com/ws` for the frontend build.

### Frontend (`rn_app/`)
```powershell
cd rn_app
npm install
npm.cmd run web    # Expo Web in browser
npm.cmd start      # Metro bundler (iOS / Android)
```

> **Note:** `start-app.ps1` currently references `C:\Users\jyotsna\source\repos\matrimonial-app`; update those paths if using `.\start-app.ps1`. Also avoid running `mvn test` while `mvn spring-boot:run` is running against the same `target/classes/` directory, or restart the backend afterward to prevent `NoClassDefFoundError`.

---

## Access Points & Environments

| Purpose | URL |
|---------|-----|
| Backend API | http://localhost:8080 |
| Swagger UI | http://localhost:8080/swagger-ui.html |
| OpenAPI JSON | http://localhost:8080/v3/api-docs |
| Public Health Check | http://localhost:8080/api/public/health |
| H2 Console *(default profile only)* | http://localhost:8080/h2-console |

### Key Configuration Properties (`application.properties`)

```properties
# Photo storage: "db" (LONGBLOB) or "filesystem"
matrimonial.photo.storage=db
matrimonial.photo.filesystem-path=matrimonial-photos
matrimonial.photo.base-url=/api/profile/photo

# Matchmaking & chat enforcement flags (enable in production)
matrimonial.chat.require-accepted-connection=false
matrimonial.chat.enforce-paid-messaging=false
matrimonial.profile.require-complete-for-interest=false
```

---

## Build and Test

```powershell
mvn test
```

Runs **41 tests**:
- **Cucumber BDD (35 scenarios):** `auth/registration.feature`, `auth/login.feature`, `profile/profile.feature`, `chat/chat.feature`, `chat/blocking.feature`, `security/security.feature`
- **`ChatJdbcIntegrationTest` (4 tests):** contact discovery, read receipts + cursor pagination, room block/report flags, connection request lifecycle
- **`MatrimonyModulesIntegrationTest` (1 test):** OTP auth, 18+ DOB check, wizard + bio moderation, home feed, search, detail, shortlist, activity hub, KYC, settings/export, tickets, and plan checkout with promo + GST
- **`ExtendedFeaturesIntegrationTest` (1 test):** co-manager invite/accept, contact reveal credit deduction, masked biodata export, DPDP consent logging, and "Found My Match" voucher generation

Verify the Expo web bundle:
```powershell
cd rn_app
npx.cmd expo export --platform web --output-dir <output-dir>
```

---

## API Overview

Base URL: `http://localhost:8080` — Protected endpoints require `Authorization: Bearer <jwt>`.

| Area | Key Endpoints |
|------|---------------|
| **Auth & OTP** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/otp/send`, `POST /api/auth/otp/verify` |
| **Profile & Wizard** | `POST /api/profile`, `GET /api/profile/me`, `GET /api/profile/{userId}`, `DELETE /api/profile/me`, `GET /api/profile/extended`, `PUT /api/profile/wizard`, `POST/DELETE /api/profile/photos`, `GET/PUT /api/profile/preferences` |
| **Discovery & Search** | `GET /api/discovery/home`, `GET /api/discovery/search`, `GET /api/discovery/profile/{userId}`, `POST /api/discovery/profile/{userId}/reveal-contact`, `GET /api/discovery/profile/{userId}/biodata?maskContact=true`, `POST /api/discovery/shortlist/{userId}`, `POST /api/discovery/hide/{userId}`, `GET/POST /api/discovery/saved-searches`, `POST /api/discovery/photo-request/**`, `GET /api/discovery/activity` |
| **Connections & Chat** | `POST /api/connections/request/{receiverId}`, `POST /api/connections/{requestId}/accept|reject`, `GET /api/connections`, `GET /api/chat/contacts`, `POST /api/chat/room/{otherUserId}`, `GET /api/chat/rooms`, `GET /api/chat/room/{roomId}/messages?limit=50&beforeId=`, `POST /api/chat/room/{roomId}/send`, `POST /api/chat/room/{roomId}/read`, `POST/DELETE /api/chat/block/{userId}`, `POST /api/chat/room/{roomId}/report` |
| **Co-Management** | `GET /api/co-managers`, `POST /api/co-managers/invite`, `POST /api/co-managers/accept`, `PUT /api/co-managers/{linkId}/permissions`, `DELETE /api/co-managers/{linkId}` |
| **Trust, Settings & Plans** | `GET/POST /api/account/verification`, `GET/PUT /api/account/notifications`, `PUT /api/account/settings`, `GET /api/account/export`, `GET /api/account/safety`, `POST /api/account/tickets`, `GET /api/account/plans`, `POST /api/account/plans/checkout`, `POST /api/account/deactivate-with-feedback`, `GET/POST /api/account/consents`, `POST /api/account/request-erasure` |
| **Admin (`ADMIN` role)** | `GET /api/admin/photos/queue`, `POST /api/admin/photos/{photoId}/moderate`, `GET /api/admin/kyc/queue`, `GET /api/admin/reports`, `POST /api/admin/orders/{orderId}/refund`, `POST /api/admin/campaigns/push` |
| **Public** | `GET /api/public/health` |

See [docs/PROJECT_DOC.md](docs/PROJECT_DOC.md) for the complete request/response details.

---

## WebSocket / STOMP Chat

- **Endpoint:** `/ws` (SockJS on web; raw `/ws/websocket` on native React Native)
- **Auth on `CONNECT`:** `Authorization: Bearer <jwt>` (validated by `StompAuthInterceptor`)
- **Send destinations:** `/app/chat.send`, `/app/chat.read`, `/app/chat.delivered`
- **Subscribe destinations:**
  - `/user/queue/messages` — private 1-to-1 messages (both REST sends and STOMP sends broadcast here)
  - `/user/queue/receipts` — real-time `DELIVERED` / `READ` updates
  - `/topic/presence` — live online/offline presence updates

---

## Frontend Screens (`rn_app/src/screens/`)

- **Onboarding / Auth:** `SplashLanguageScreen`, `LoginScreen`, `RegisterScreen`, `OtpAuthScreen`
- **Main Tabs (5):** `HomeScreen`, `SearchScreen`, `ActivityScreen` (incl. Photo Requests), `RoomsScreen` (Contacts & Chat Inbox), `ProfileScreen`
- **Stack Screens:** `ProfileDetailScreen` (with Contact Reveal modal & Biodata export), `ChatScreen` (with icebreakers, scam-safety banner, sender attribution, receipts, block/report), `ProfileWizardScreen` (6 steps), `PartnerPreferencesScreen`, `CoManagerScreen`, `TrustCenterScreen`, `SettingsScreen` (incl. DPDP consent toggles), `SafetyCenterScreen`, `MembershipPlansScreen`, `DeactivateAccountScreen`
- **Shared Components:** `src/components/StateViews.js` (`OfflineBanner`, `AccountStateCard` for `UNDER_REVIEW`, `SUSPENDED`, `NO_MATCHES`)

---

## Security & Production Notes

- **Public routes:** `/api/auth/**`, `/api/public/**`, `/ws/**`, `/h2-console/**` (disabled in `test`/`prod`), `/v3/api-docs/**`, `/swagger-ui/**`.
- **Sandbox adapters to swap in production:** `SandboxOtpProvider` (SMS/email OTP), `SandboxPaymentGateway` (UPI/Razorpay/Stripe/IAP), and KYC auto-approval (OCR + live selfie liveness check).
- **Scale & secrets:** Use Redis Pub/Sub / RabbitMQ STOMP relay for multi-instance WebSocket scaling, apply [chat_schema_reference.sql](src/main/resources/sql/chat_schema_reference.sql) before running MySQL with `ddl-auto=validate`, and override `matrimonial.jwt.secret` and DB credentials via environment variables.
