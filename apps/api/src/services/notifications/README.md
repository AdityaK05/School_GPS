# Notifications Service (Team Ownership: Communications & Messaging)

## 1. Service Mission & Scope
The Notifications Service manages multi-channel delivery (Firebase Cloud Messaging, SMS, WhatsApp, and in-app inbox) for all school transport alerts, arrival notifications, and safety exception triage.

## 2. 10,000 Parent Scalability Target
- **High Fan-Out Concurrency:** Capable of dispatching 10,000 push notifications within a 60-second morning arrival rush window.
- **Provider Abstraction:** Implements `INotificationProvider` with dry-run fallback when credentials are not configured, ensuring zero development/test crashes.
- **Audited Notification Log:** Every sent notification is persisted with `delivery_status` ('DELIVERED', 'FAILED', 'PENDING') for parental accountability.

## 3. Interfaces & Contracts
- **Inbound Endpoints:**
  - `GET /api/v1/parent/notifications`: Fetch parent notification feed.
  - `PATCH /api/v1/parent/notifications/:id/read`: Mark notification as read.
- **Internal APIs:**
  - `notifyGuardians(studentId, schoolId, type, title, body)`: Personalize and deliver to all active device tokens of linked guardians.

## 4. Developer Onboarding (Job Posting Reference)
- **Role:** Communications & Push Notification Engineer
- **Tech Stack:** Node.js / TypeScript, Firebase Admin SDK (FCM HTTP v1), Twilio / SMS Gateways.
- **Key Deliverable:** Guarantee 99.9% message delivery rate with sub-second transmission.
