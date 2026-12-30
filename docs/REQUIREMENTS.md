# Matrimony App — Product Requirements & Screen Specification

## 1. Document Overview

This document defines the complete screen architecture, functional requirements, user states, and trust/safety controls for a consumer matrimony application (Web, iOS & Android). The design accounts for both individual candidates and family members managing profiles on behalf of a candidate.

---

## 2. Core User Roles & States

| Role / State | Description |
|--------------|-------------|
| **Guest User** | Unauthenticated user viewing onboarding, language selector, and value propositions. |
| **Incomplete Profile User** | Registered user who has not completed mandatory profile fields or primary photo upload (restricted from sending interests). |
| **Free Verified User** | Active user with basic discovery, daily match limits, icebreaker messaging, and ability to receive/accept interests. |
| **Premium / Paid User** | Subscribed user (`GOLD`, `DIAMOND`, `VIP`) with direct contact view quotas, unlimited custom messaging, profile boosts, and full visitor visibility. |
| **Co-Manager (Parent/Sibling)** | Linked secondary account managing a candidate's profile with explicit permission controls and clear visibility badges (e.g., *"Profile Managed by Parent"*, *"Sent by Father"*). |
| **Admin / Moderator** | Internal role accessing `/api/admin/**` for photo moderation, KYC review, fake-profile/report triage, refunds, and push campaigns. |

---

## 3. Screen-by-Screen Functional Specification

### Module A: Onboarding & Authentication

1. **Splash & Language Selection Screen**
   - Brand logo, tagline, and regional language selector (**English, Hindi, Marathi, Tamil**).
   - Persists language preference across UI labels and account settings.
   - CTAs: **Get Started** and **Login**.

2. **Registration / Login & OTP Verification Screen**
   - Mobile number / email input with **6-digit OTP** verification and rate-limited resend timer (30s cooldown).
   - **"Profile Created For"** selector: `SELF`, `SON`, `DAUGHTER`, `BROTHER`, `SISTER`, `RELATIVE`.
   - Mandatory **Terms of Service & Privacy Policy** consent checkbox.
   - **Legal Age Validation:** Blocks underage registration (< 18 years based on Date of Birth).

3. **Multi-Step Profile Creation Wizard (6 Steps)**
   - Visible progress bar with **Save & Exit** support at every step:
     - **Step 1 — Basic Identity:** Full Name (option to display initials only), Gender, Date of Birth, Height (cm), Marital Status, Mother Tongue, City/State/Country.
     - **Step 2 — Community & Beliefs:** Religion, Caste/Community (*"Caste No Bar"* toggle), Sub-caste, Gotra, Horoscope details (Time/Place of Birth, Manglik status).
     - **Step 3 — Education & Career:** Highest Qualification, College/University, Employment Type, Occupation/Role, Annual Income bracket & numeric INR.
     - **Step 4 — Family Background:** Family Type (Nuclear/Joint), Family Values (Traditional/Moderate/Liberal), Father's & Mother's Occupation, Siblings (count & married), Ancestral Origin.
     - **Step 5 — Lifestyle & Bio:** Diet (Veg, Non-Veg, Eggetarian, Jain, Vegan), Smoking/Drinking habits, Hobbies/Interests, and moderated *"About Me"* bio with prompt suggestions.
     - **Step 6 — Photo Upload & Privacy:** Primary photo + up to 8 gallery photos; visibility toggle (`PUBLIC`, `ACCEPTED_ONLY`, `BLUR_UNTIL_APPROVED`).

4. **Partner Preferences Setup Screen**
   - Age & Height range, Marital Statuses, Religions/Communities, Minimum Education & Income, Locations/Countries.
   - **Strict Filter** toggle to prevent out-of-criteria profiles from sending interests.

---

### Module B: Discovery & Matchmaking

5. **Home / Daily Recommendations Feed**
   - Top summary bar: Profile completion %, Trust Shield status, active Membership tier.
   - Horizontal carousels: **Daily Top Picks**, **New Joins This Week**, **Matches Near You**, **Mutual Preferences**.
   - Match cards display: Photo (or protected placeholder), Name/ID, Age, Height, Education, Profession, City, Match Score %, *"Managed by"* tag, Verified shield, Online indicator, and quick actions (**Skip**, **Shortlist**, **Send Interest**).

6. **Search & Advanced Filter Screen**
   - Keyword / Profile ID search bar.
   - Collapsible filters: Religion, City, Age range, Diet, **Verified Profiles Only**, **With Photo Only**.
   - **Save Search** preset button and **Sort** options (`Relevance`, `Recently Active`, `Newest First`).
   - Empty-state card with **Relax Filters** action when no matches are found.

7. **Full Profile Detail Screen**
   - Photo gallery with **Request Photo** button when locked.
   - Trust badges (`Govt ID Verified`, `Selfie Verified`, `Career Verified`).
   - **Compatibility Breakdown** comparing Partner Preferences against candidate attributes.
   - Tabbed details: **About**, **Family**, **Career**, **Horoscope**.
   - Sticky bottom action bar: **Send Interest**, **Chat**, **View Contact** (triggers Contact Reveal Confirmation Modal).
   - Overflow / More Actions: **Shortlist**, **Export Biodata PDF**, **Hide Profile**, **Block User**.

---

### Module C: Interests, Shortlists & Communication

8. **Activity / Connections Hub**
   - Tabs: **Received** (Accept/Decline), **Accepted** (Open Chat), **Sent** (Pending/Viewed/Accepted/Declined), **Shortlisted** (with private personal notes), and **Visitors** (partially gated for Free users with upgrade prompt).

9. **Chat & Messaging Inbox**
   - Single-query contact discovery list with profile photo/initials, live online/offline dot, unread count badge, last message preview, and block/report indicators.
   - 1-to-1 private real-time chat via WebSocket/STOMP (`/user/queue/messages`).
   - Read receipts (`SENT` → `DELIVERED` → `READ` on `/user/queue/receipts`) and timestamps.
   - Live presence broadcast on `/topic/presence`.
   - Scam-safety banner, icebreaker prompt chips, and **Report / Block / Unblock** controls.

---

### Module D: Trust, Safety & Account Management

10. **Trust & Verification Center**
    - Identity Verification (Govt ID: Aadhaar/Passport/Driving License), Selfie Liveness Check, and Employment/Education Verification.
    - Raw ID files are automatically purged after verification (`rawFilePurged = true`).

11. **My Profile & Edit Screen**
    - **Preview Profile as Others See It** button, section editing, and direct navigation shortcuts to all modules (Wizard, Preferences, Co-Manager, Trust, Plans, Settings, Safety, Deactivate).

12. **Privacy, Notifications & Account Settings Screen**
    - Photo Privacy (`PUBLIC`, `ACCEPTED_ONLY`, `BLUR_UNTIL_APPROVED`), Contact Privacy (`ACCEPTED_PAID`, `HIDE_UNTIL_APPROVED`).
    - Profile Visibility: `ACTIVE`, **Snooze** (1–4 weeks), `DEACTIVATED`.
    - Notification toggles (Push, SMS, WhatsApp, Email & per-event toggles).
    - **Download My Data** (JSON export preview) and DPDP consent controls.

13. **Safety Center, Help & Legal Screen**
    - Red-flag safety guidelines, **Blocked Users** list (with Unblock), Helpdesk ticket submission, and Grievance Officer contact details (48-hour SLA).

---

### Module E: Monetization & Growth

14. **Membership Plans & Upgrade (Paywall) Screen**
    - Tier comparison: **Basic Free** (`₹0`), **Gold 3-Month** (`₹2,999`, 30 contact views), **Diamond 6-Month** (`₹4,999`, 75 contact views), **Assisted / VIP Matchmaker 12-Month** (`₹12,999`, 250 contact views).
    - Promo code support (`WELCOME10`, `FESTIVE20`, `FAMILY15`), **18% GST** tax breakdown, payment method selector (`UPI`, `Card`, `NetBanking`), and Billing History view.

---

## 4. Extended Requirements (Critical Matrimony Additions)

### 4.1 Multi-User / Family Co-Management Mechanics
- **Invite & Linking Flow:** Profile owners generate a unique invite code (`CM-XXXXXX`) for a parent, sibling, or relative; co-managers accept the code to link to the profile.
- **Granular Permissions:** Per-link toggles for `canAcceptInterests`, `canChat`, and `canEditProfile`.
- **Sender Attribution:** Messages and actions are tagged with `senderLabel` (e.g., *"Sent by Father"*).
- Links can be revoked at any time by either party.

### 4.2 Edge-Case & Empty-State UX
- **Under-Review / Pending Approval (`UNDER_REVIEW`):** Displayed while photos/bio are in the moderation queue.
- **Zero Matches / Strict Filter Dead-End (`NO_MATCHES`):** Prompts users to relax filters with a single-tap reset button.
- **Suspended / Banned Account (`SUSPENDED`):** Clear policy-violation notice with Appeal CTA.
- **Offline / Poor Network Banner:** Non-blocking banner indicating cached data mode for low-bandwidth networks.

### 4.3 Contact Reveal & Downloadable Biodata (PDF)
- **Contact Reveal Confirmation Modal:** Explicit warning before consuming 1 Contact View credit; repeat views of the same profile do not deduct additional credits.
- **1-Click Biodata Export:** Generates a formatted matrimony biodata with watermark and optional contact masking (`maskContact=true`) ready for sharing with relatives on WhatsApp.

### 4.4 Post-Match / Success & Churn Capture Flow
- **"Found My Match" Deactivation Flow:** Captures leaving reason (`FOUND_MATCH_APP`, `FOUND_MATCH_OUTSIDE`, `TAKING_BREAK`, `PRIVACY`, `OTHER`).
- Users who met on the app can submit a partner name and success story to receive a gift voucher code (`MATCH-XXXXXX`).

### 4.5 Compliance (DPDP Act, India) & Admin Scope
- **DPDP Consent Logs:** Explicit, versioned consent records (`DPDP-v1.0`) for sensitive personal data (religion, caste, horoscope, KYC IDs) and a **30-day data-erasure SLA**.
- **Admin / Moderation Backend Scope (`/api/admin/**`):**
  - Photo approval / rejection queue
  - KYC verification review queue
  - Reported / fake-profile flagged chat rooms
  - Refund initiation tracking
  - Push-notification campaign triggers

---

## 5. Non-Functional & Technical Requirements

- **Content Moderation:** Profanity filtering and automatic hiding of phone numbers, emails, and social handles in bios for free-tier users.
- **Data Security:** Stateless JWT auth on REST and STOMP `CONNECT`, BCrypt password hashing, strict room-participant authorization, and raw KYC file purging post-verification.
- **Performance:** Single-query JDBC projections (avoiding N+1 queries), capped pagination (50 contacts / 200 messages), and composite database indexes.
