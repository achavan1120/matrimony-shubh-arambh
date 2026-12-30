# Matrimony App — Technical Project Documentation

## 1. Overview

Full-stack matrimony application built with:
- **Backend:** Java 17+, Spring Boot 3.2.5, Spring Security (Stateless JWT), Spring Data JPA + `JdbcTemplate` / `NamedParameterJdbcTemplate`, Spring WebSocket (STOMP + SockJS), SpringDoc OpenAPI / Swagger UI.
- **Database:** H2 in-memory (default & `test` profiles), MySQL 8 (`prod` profile; schema reference compatible with PostgreSQL notes).
- **Frontend (`rn_app/`):** Expo ~51, React Native 0.74, React Navigation (Bottom Tabs + Stack), Axios, AsyncStorage, `@stomp/stompjs` + `sockjs-client`.

---

## 2. Architecture & Design Patterns

### Hexagonal Architecture (Ports & Adapters)
```
Driving Adapters (REST / STOMP)        -->  Inbound Ports (domain.port.in.*)
  Auth, Otp, Profile, Discovery,              ChatUseCase, ConnectionUseCase,
  Chat, CoManager, Account, Admin             DiscoveryUseCase, CoManagerUseCase,
                                              OtpAuthUseCase, AccountUseCase
                                                       |
                                                       v
                                            Application Services (service.*)
                                                       |
                                                       v
Driven Adapters (JDBC / JPA / WS)      <--  Outbound Ports (domain.port.out.*)
  ChatJdbcRepository,                         ChatPersistencePort,
  ConnectionJdbcRepository,                   ConnectionPersistencePort,
  ActivityJdbcRepository,                     DiscoveryQueryPort,
  PresenceService, Sandbox adapters           PresencePort
```
Enforced by `HexagonalArchitectureTest` (verifies port bindings and ensures `domain.port.*` has zero Spring/JPA/Servlet dependencies).

| Pattern / Practice | Where Used | Purpose |
|--------------------|------------|---------|
| **Hexagonal (Ports & Adapters)** | `domain/port/in/*`, `domain/port/out/*`, services & adapters | Decouples core use cases from REST, WebSocket, and persistence frameworks. |
| **Strategy Pattern** | `ContentModerator`, `MatchScoringStrategy`, `OtpProvider`, `PaymentGateway`, `ConnectionPolicy` | Decouples business logic from replaceable providers (e.g., swap sandbox OTP/payment for Twilio/Razorpay). |
| **Repository Pattern (Hybrid JPA + JDBC)** | `ChatJdbcRepository`, `ConnectionJdbcRepository`, `DiscoveryJdbcRepository`, `ActivityJdbcRepository` | Uses `JdbcTemplate` / `NamedParameterJdbcTemplate` for high-performance, single-query projections and cursor pagination without N+1 queries. |
| **Observer Pattern (Presence)** | `PresenceService` | Listens to `SessionConnectedEvent` / `SessionDisconnectEvent` with a thread-safe `ConcurrentHashMap<String, Set<String>>` (multi-tab aware) and broadcasts to `/topic/presence`. |
| **i18n Context Provider** | `rn_app/src/i18n.js` | Persists and supplies `en`, `hi`, `mr`, `ta` translations across screens. |
| **Composite Indexing & Pagination** | Entities + `chat_schema_reference.sql` | Indexes hot lookup columns (`chatRoomId + sent_at`, `gender + age`, `user_id`, etc.) and caps query sizes. |

---

## 3. Running & Testing

### Start Backend (PowerShell, repo root)
```powershell
$env:JAVA_HOME = "C:\Program Files\JetBrains\IntelliJ IDEA Community Edition 2024.3.4.1\jbr"
$env:PATH = "C:\Program Files\JetBrains\IntelliJ IDEA Community Edition 2024.3.4.1\plugins\maven\lib\maven3\bin;$env:PATH"
mvn spring-boot:run
```
- **API Base URL:** `http://localhost:8080`
- **Swagger UI:** `http://localhost:8080/swagger-ui.html`
- **H2 Console (default profile):** `http://localhost:8080/h2-console`

### Start Frontend (`rn_app/`)
```powershell
cd rn_app
npm install
npm.cmd run web
```

### Run Tests
```powershell
mvn test                          # Full suite (Cucumber BDD + Integration tests)
mvn test -Dtest=ChatJdbcIntegrationTest
mvn test -Dtest=MatrimonyModulesIntegrationTest
mvn test -Dtest=ExtendedFeaturesIntegrationTest
```

### Verify Expo Web Bundle
```powershell
cd rn_app
npx.cmd expo export --platform web --output-dir <output-dir>
```

---

## 4. Complete REST API Reference

All protected endpoints require `Authorization: Bearer <jwt>`.

### Authentication & OTP
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | Public | Register with email, password, fullName |
| `POST` | `/api/auth/login` | Public | Login and receive JWT |
| `POST` | `/api/auth/otp/send` | Public | Request 6-digit OTP (30s resend cooldown) |
| `POST` | `/api/auth/otp/verify` | Public | Verify OTP, enforce 18+ DOB & consent, authenticate |

### Profile, 6-Step Wizard & Partner Preferences
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` / `GET` / `DELETE` | `/api/profile`, `/api/profile/me`, `/api/profile/{userId}` | Core profile CRUD |
| `POST` / `GET` | `/api/profile/photo`, `/api/profile/photo/me`, `/api/profile/photo/{userId}` | Multipart photo upload/retrieval |
| `GET` | `/api/profile/extended` | Full profile + completion % + badges + gallery |
| `PUT` | `/api/profile/wizard` | Save one or more steps of the 6-step wizard (bio auto-moderated) |
| `POST` / `DELETE` | `/api/profile/photos`, `/api/profile/photos/{photoId}` | Gallery manager (max 8 photos) |
| `GET` / `PUT` | `/api/profile/preferences` | Partner preferences & strict filter toggle |

### Discovery, Search, Activity, Contact Reveal & Biodata
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/discovery/home` | Summary bar + Daily Top Picks, New Joins, Near You, Mutual Preferences |
| `GET` | `/api/discovery/search` | Paginated search with keyword, filters, verified/photo flags, sort |
| `GET` | `/api/discovery/profile/{userId}` | Full detail + compatibility breakdown + privacy gating + visit log |
| `POST` | `/api/discovery/profile/{userId}/reveal-contact` | Reveal phone number (deducts 1 credit on first view) |
| `GET` | `/api/discovery/profile/{userId}/biodata?maskContact=true` | Formatted biodata export with watermark |
| `POST` | `/api/discovery/shortlist/{userId}` | Toggle shortlist or save private note |
| `POST` | `/api/discovery/hide/{userId}` | Hide / skip profile |
| `GET` / `POST` | `/api/discovery/saved-searches` | List / save search presets |
| `POST` | `/api/discovery/photo-request/{ownerId}` | Request access to locked gallery |
| `POST` | `/api/discovery/photo-request/{requestId}/respond?approve=true` | Approve / reject photo access |
| `GET` | `/api/discovery/activity` | Received, Accepted, Sent, Shortlisted, Visitors (free-tier gated) |

### Connections & Real-Time Chat
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/connections/request/{receiverId}` | Send interest/connection request |
| `POST` | `/api/connections/{requestId}/accept` / `reject` | Accept or reject request |
| `GET` | `/api/connections` | List user's connection requests |
| `GET` | `/api/chat/contacts?onlyAccepted=false` | Single-query contact list with presence, preview, unread count |
| `POST` | `/api/chat/room/{otherUserId}` | Create or retrieve 1-to-1 chat room |
| `GET` | `/api/chat/rooms` | List user's chat rooms |
| `GET` | `/api/chat/room/{roomId}/messages?limit=50&beforeId=` | Cursor-paginated history (marks incoming `READ`) |
| `POST` | `/api/chat/room/{roomId}/send` | Persist & broadcast message via WebSocket |
| `POST` | `/api/chat/room/{roomId}/read` | Mark incoming messages `READ` and send receipt |
| `POST` / `DELETE` | `/api/chat/block/{userId}` | Block / unblock user & sync room block flag |
| `POST` | `/api/chat/room/{roomId}/report` | Flag chat room as reported with reason |

### Family Co-Management
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/co-managers` | List invites created by me & profiles I co-manage |
| `POST` | `/api/co-managers/invite` | Generate `CM-XXXXXX` invite code & set permissions |
| `POST` | `/api/co-managers/accept` | Accept invite code and link account |
| `PUT` | `/api/co-managers/{linkId}/permissions` | Update `canAcceptInterests`, `canChat`, `canEditProfile` |
| `DELETE` | `/api/co-managers/{linkId}` | Revoke co-manager link |

### Trust, Settings, Safety, DPDP Consents & Monetization
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` / `POST` | `/api/account/verification` | KYC status & submit verification (raw file purged) |
| `GET` / `PUT` | `/api/account/notifications` | Channel & event notification toggles |
| `PUT` | `/api/account/settings` | Language, photo/contact privacy, snooze (1–4 weeks) |
| `GET` | `/api/account/export` | Export account data |
| `GET` | `/api/account/safety` | Safety guidelines, blocked users, reports, tickets, grievance officer |
| `POST` | `/api/account/tickets` | Submit helpdesk/support ticket |
| `GET` | `/api/account/plans` | Membership tiers & billing history |
| `POST` | `/api/account/plans/checkout` | Checkout plan with promo code (`WELCOME10`, `FESTIVE20`, `FAMILY15`) + 18% GST |
| `POST` | `/api/account/deactivate-with-feedback` | Found My Match / churn capture + `MATCH-XXXXXX` voucher |
| `GET` / `POST` | `/api/account/consents` | List / record DPDP consent logs |
| `POST` | `/api/account/request-erasure` | Schedule permanent data erasure (30-day SLA) |

### Admin Moderation (`ADMIN` role required)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/admin/photos/queue` | Photo approval queue |
| `POST` | `/api/admin/photos/{photoId}/moderate?approve=true` | Approve / reject photo |
| `GET` | `/api/admin/kyc/queue` | KYC review queue |
| `GET` | `/api/admin/reports` | Reported / fake-profile flagged chat rooms |
| `POST` | `/api/admin/orders/{orderId}/refund` | Initiate refund review (stub) |
| `POST` | `/api/admin/campaigns/push` | Queue push-notification campaign (stub) |

---

## 5. WebSocket / STOMP Contract

- **Endpoint:** `/ws` (SockJS on web; raw `/ws/websocket` on React Native)
- **Auth Header on `CONNECT`:** `Authorization: Bearer <jwt>`
- **Send Destinations:**
  - `/app/chat.send` — `{ "chatRoomId": 1, "content": "Hello" }`
  - `/app/chat.read` — `{ "chatRoomId": 1 }`
  - `/app/chat.delivered` — `{ "chatRoomId": 1 }`
- **Subscribe Destinations:**
  - `/user/queue/messages` — private 1-to-1 message delivery
  - `/user/queue/receipts` — `DELIVERED` / `READ` updates
  - `/topic/presence` — live online/offline events

---

## 6. Frontend Screen Map (`rn_app/src/screens/`)

- **Auth Stack:** `SplashLanguageScreen`, `LoginScreen`, `RegisterScreen`, `OtpAuthScreen`
- **Main Tabs:** `HomeScreen`, `SearchScreen`, `ActivityScreen`, `RoomsScreen`, `ProfileScreen`
- **Stack Screens:** `ProfileDetailScreen`, `ChatScreen`, `ProfileWizardScreen`, `PartnerPreferencesScreen`, `CoManagerScreen`, `TrustCenterScreen`, `SettingsScreen`, `SafetyCenterScreen`, `MembershipPlansScreen`, `DeactivateAccountScreen`
- **Shared Components:** `StateViews.js` (`OfflineBanner`, `AccountStateCard`)

---

## 7. Production Readiness Checklist

- Set `matrimonial.chat.require-accepted-connection=true` in production if strict `ACCEPTED` connection gating is required before messaging.
- Replace sandbox adapters (`SandboxOtpProvider`, `SandboxPaymentGateway`, KYC auto-approval) with live providers (Twilio/MSG91, Razorpay/Stripe/IAP, OCR/liveness service).
- Apply database migrations (including [chat_schema_reference.sql](file:///c:/Users/jyotsna/source/repos/matrimony/src/main/resources/sql/chat_schema_reference.sql)) before starting with MySQL `ddl-auto=validate`.
- Move `PresenceService` session tracking and STOMP broker to Redis Pub/Sub / RabbitMQ STOMP relay when scaling horizontally across multiple instances.
- Override `matrimonial.jwt.secret` and database credentials via environment variables.
