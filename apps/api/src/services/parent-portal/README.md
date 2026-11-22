# Parent Portal & AI Assistant Service (Team Ownership: Consumer Experience & AI)

## 1. Service Mission & Scope
The Parent Portal Service provides a calm, trustworthy consumer mobile experience for parents. It features real-time child journey tracking and the **Aegis AI Parent Transport Assistant** (powered by Groq production models).

## 2. Security & AI Determinism Architecture
- **Strict Read-Only Layer:** The AI assistant is strictly read-only and cannot alter journey states, override safety checks, or modify attendance records.
- **Guardian RBAC & Student Isolation:** Parents can only query information about their legally enrolled children (`getAuthorizedStudents`). Cross-tenant or unauthorized child queries are rejected before reaching the model.
- **Grounding Domain Tools:**
  - `getChildJourney`: Status of active trip.
  - `getChildCurrentLocation`: Bus coordinates and landmark description.
  - `getChildETA`: Deterministic Haversine-based ETA with urban buffer.
  - `getChildBoardingStatus`: Verified RFID scan status.
  - `getChildActiveExceptions`: Any active delays or route deviations.
- **Model Fallback:** Configured via `GROQ_MODEL` environment variable (compatible with current Groq free-tier production models) with automated deterministic fallback on rate limits or network issues.

## 3. Interfaces & Contracts
- **Inbound Endpoints:**
  - `GET /api/v1/parent/children`: List guardian's enrolled children.
  - `GET /api/v1/parent/children/:id/journey`: Current transit telemetry and ETA.
  - `POST /api/v1/parent/ai/chat`: Grounded conversational interface.

## 4. Developer Onboarding (Job Posting Reference)
- **Role:** Full-Stack Consumer & AI Engineer
- **Tech Stack:** React / TypeScript, Groq LLM API, Tool-Calling Agents, REST APIs.
- **Key Deliverable:** High-engagement, zero-hallucination mobile assistant for school parents.
