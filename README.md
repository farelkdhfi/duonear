# DUONEAR — A Digital Space for Couples

![Next.js](https://img.shields.io/badge/Next.js-16.5.0-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33)
![Tests](https://img.shields.io/badge/Tests-1238%20Passed-brightgreen)
![Deployment](https://img.shields.io/badge/Deployment-Vercel-black?logo=vercel)

DUONEAR is a full-stack relationship management platform designed to help couples communicate, collaborate, and grow together through shared goals, emotional check-ins, financial planning, interactive activities, and AI-powered conversations.

Beyond its user-facing features, DUONEAR demonstrates practical software engineering through database-level authorization, real-time synchronization, automated testing, subscription management, payment integration, and continuous integration.

**Live Demo:** [duonear.com](https://duonear.com)

---

## Key Features

### Relationship Management

- Secure authentication and personalized user profiles.
- Relationship onboarding through invitation codes.
- Shared and private spaces with relationship-scoped access control.
- Personalized dashboard displaying relationship activities and progress.

### Shared Goals & Savings

- Financial and non-financial shared goals.
- Progress tracking through interactive checklists.
- Individual savings contributions and contribution history.
- Shared financial progress synchronized between partners.

### Mood Check-in

- Daily emotional journaling with mood, energy, and stress indicators.
- Personal reflections and emotional needs.
- Partner check-ins and historical records.
- Real-time synchronization of check-in updates.

### Shared Notes

- Collaborative space for ideas, messages, travel plans, and personal thoughts.
- Categorization, favorites, pinning, and interactive checklists.
- Editable masonry board with inline editing.

### Planner & Countdown

- Shared calendar for important events and relationship activities.
- Event scheduling and timeline management.
- Countdown tracking for meaningful upcoming dates.
- Shareable countdown cards.

### AI Assistant

- Conversational AI assistant for relationship-related discussions.
- Conversation history and contextual interactions.
- Dedicated server-side AI processing through Supabase Edge Functions.
- Conversation-owner and relationship-membership authorization at the Edge Function boundary.
- Atomic daily usage quotas enforced in PostgreSQL (Free: 0, Plus: 5, Pro: 20 messages per user per UTC day).
- Locale-aware AI response instructions for Indonesian and English.

### AI Debate

An AI-assisted discussion space designed to help couples navigate disagreements constructively.

- Real-time communication between partners.
- Context-aware AI mediation throughout discussions.
- Separation of opinions and factual claims.
- Structured final conclusions based on the discussion.
- Customizable communication styles: Formal, Gentle, Playful, and Dramatic.
- Dual AI provider integration using OpenRouter and Groq with automatic fallback.
- Database-level safeguards against duplicate AI conclusions.
- Edge Function authentication and relationship-membership checks before transcript retrieval.
- Locale-aware mediation and final-verdict response instructions.

### Couple Q&A

- 512 relationship questions across five categories, available in Indonesian and English.
- Database-backed question translations with stable question IDs, preserving existing answers and session history.
- Locale-aware active sessions, rerolls, reveal, history, and dashboard previews.
- Shared question sessions and answer history.
- Privacy boundaries that prevent unauthorized access to answers.
- Real-time session synchronization between partners.

### Draw & Guess

- Interactive drawing and guessing game for couples.
- Shared game sessions, timed rounds, and guessing mechanics.
- 500 database-backed words in Indonesian and English across three difficulty levels.
- Locale-aware word selection, secret words, letter clues, round results, and chemistry cards.
- Cross-language guess validation within shared game sessions, with existing scores and history preserved.
- Restricted access to secret-word metadata and locale-aware query caching.
- Chemistry scoring and shareable results.
- Real-time game-state updates.

### Activity Feed

- Automatically generated relationship activity timeline.
- Database-triggered activity logging.
- Consistent tracking of goals, savings, checklists, check-ins, and other shared activities.

### Personalization & Relationship Wrapped

- Customizable share-card templates.
- Relationship activity summaries and visual memories.
- Screen-time tracking and relationship progression tiers.
- Personalized icons and visual preferences.
- Subscription-based access to premium customization.

### Subscription & Payments

- Free, Plus, and Pro subscription tiers.
- Time-limited premium trials.
- Integrated checkout through Mayar.
- Server-side payment verification and subscription activation.
- Idempotent payment settlement.
- Optional payment backend in Go and PostgreSQL ([PayRecon](https://github.com/farelkdhfi/payrecon)), switched off by default.
- Subscription expiration handling and database-level premium entitlement enforcement.

### Localization & Responsive Design

- Expanded Indonesian and English localization across AI features, Q&A, Draw & Guess, subscriptions, checkout, Wrapped, screen time, share templates, and countdowns.
- Locale-aware presentation of dates, numbers, and durations, while preserving existing user-generated content.
- Responsive layouts for desktop and mobile devices.
- Consistent navigation and reusable UI components.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS, Framer Motion, Lucide Icons |
| 3D | Three.js (landing page characters) |
| State & Server Data | TanStack Query |
| Forms & Validation | React Hook Form, Zod |
| Backend | Supabase, PostgreSQL |
| Authentication | Supabase Auth |
| Authorization | PostgreSQL Row Level Security |
| Serverless Functions | Supabase Edge Functions, Deno |
| Real-time Communication | Supabase Realtime |
| AI Integration | OpenRouter, Groq |
| Payment Gateway | Mayar |
| Payment Service (optional) | [PayRecon](https://github.com/farelkdhfi/payrecon): Go, PostgreSQL |
| Internationalization | next-intl |
| Unit & Component Testing | Vitest, React Testing Library |
| Integration Testing | Vitest, Local Supabase |
| End-to-End Testing | Playwright, Chromium |
| Local Infrastructure | Docker, Supabase CLI |
| Continuous Integration | GitHub Actions |
| Version Control | Git, GitHub |
| Deployment | Vercel |

---

## System Architecture

```mermaid
flowchart TD
    U[Web Browser] --> N[Next.js App Router]
    N --> Q[TanStack Query]
    N --> API[Next.js API Routes]

    Q --> AUTH[Supabase Auth]
    Q --> DB[PostgreSQL]
    Q --> RT[Supabase Realtime]
    Q --> EF[Supabase Edge Functions]

    AUTH --> DB
    DB --> RLS[Row Level Security]
    DB --> TR[Database Triggers]
    DB --> RPC[Database Functions / RPC]

    EF --> AI1[OpenRouter]
    EF --> AI2[Groq]
    EF --> DB

    API --> PAY[Mayar Payment Gateway]
    API -.->|optional| PR[PayRecon, Go service]
    PR -.-> PAY
    PR -.->|signed events| SET
    PAY --> WH[Payment Webhook]
    WH --> SET[Server-side Payment Settlement]
    SET --> DB
```

The application uses a feature-oriented architecture, separating presentation, server-state management, validation, API access, and database operations into dedicated modules.

Business-critical authorization and data integrity rules are enforced at the database and server layers rather than relying exclusively on frontend restrictions.

---

## Architecture Highlights

### Feature-Oriented Modular Architecture

Application functionality is organized into independent feature modules containing API clients, query hooks, validation schemas, types, utilities, components, and automated tests.

This structure improves maintainability, separation of concerns, and testability as the application grows.

### Database-Level Authorization

PostgreSQL Row Level Security policies enforce user and relationship-scoped data access.

Integration tests verify that unauthorized users cannot access or modify another relationship's protected resources, including private Q&A sessions and subscription-related data.

### Database-Driven Activity Logging

Relationship activity records are generated through PostgreSQL triggers rather than manual logging in individual frontend operations.

This centralizes activity logging and reduces inconsistencies across application workflows.

### Real-Time Synchronization

Supabase Realtime subscriptions synchronize selected application states between partners.

TanStack Query manages server-state caching and invalidation, while dedicated Realtime hooks handle subscription lifecycle, event filtering, and cleanup.

### Resilient AI Processing

The AI discussion pipeline uses multiple AI providers with fallback mechanisms, response validation, and processing recovery safeguards.

Database constraints help prevent duplicate final conclusions during concurrent requests.

### Secure Payment Processing

Payment creation, status verification, webhook handling, and subscription settlement are processed through server-side endpoints.

Payment settlement includes invoice and amount verification, idempotency safeguards, and restricted subscription activation.

New orders can also go through [PayRecon](https://github.com/farelkdhfi/payrecon), a separate Go service that recovers from timeouts, lost webhooks and late payments. CI tests this path end to end with a real PayRecon process and a fake Mayar server. It is off by default and does not handle live payments yet. [docs/payments.md](docs/payments.md) explains both paths.

### Subscription Entitlement Enforcement

Premium features are protected through both application-level checks and database-level policies.

Subscription expiration and trial eligibility are handled independently of frontend display state, reducing the risk of unauthorized premium access.

### Screen-Time Coordination

Screen-time tracking measures elapsed visible-page usage rather than blindly incrementing fixed counters.

Browser Web Locks provide multi-tab coordination where supported, reducing duplicate tracking within the same browser environment.

---

## Project Structure

```text
duonear/
├── .github/
│   └── workflows/           # Continuous integration
├── docs/                    # Payment guide and development history
├── e2e/                     # Playwright browser tests
├── messages/                # Localization resources
├── public/                  # Static assets
├── scripts/                 # Automated test runners
├── src/
│   ├── app/                 # Next.js routes, layouts and API endpoints
│   ├── assets/              # Application visual assets
│   ├── components/          # Shared UI and layout components
│   ├── features/            # Feature-oriented application modules
│   ├── i18n/                # Internationalization configuration
│   ├── lib/                 # Shared utilities and service clients
│   ├── providers/           # Application-level providers
│   └── tests/               # Test infrastructure and integration tests
├── supabase/
│   ├── functions/           # Serverless Edge Functions
│   └── migrations/          # Version-controlled database migrations
├── playwright.config.ts
└── package.json
```

Individual feature modules typically follow this structure:

```text
feature/
├── api.ts
├── queries.ts
├── schemas.ts
├── types.ts
├── utils.ts
├── components/
└── *.test.ts
```

---

## Automated Testing & Quality Assurance

DUONEAR implements a multi-layered testing strategy covering isolated business logic, database behavior, UI components, and browser-based user workflows.

### Testing Results

| Testing Layer | Passed | Framework |
|---|---:|---|
| Unit & Component Tests | 1,079 | Vitest |
| Database Integration Tests | 142 | Vitest + Supabase |
| Edge Function Authorization Tests | 4 | Vitest + Supabase Edge Runtime |
| End-to-End Tests | 13 | Playwright |
| **Total** | **1,238** | |

A total of 1,238 distinct automated tests passed across validation runs: 1,196 unit and database integration tests in the AI hardening regression run, 15 additional Q&A localization tests and 10 additional Draw & Guess localization tests in subsequent targeted runs, four Edge Function authorization tests in a separate runtime-enabled run, and 13 Playwright tests at the preceding localization checkpoint. The four runtime tests are skipped by default unless explicitly enabled. The Q&A patch passed 76 targeted unit and component tests and 15 targeted integration tests, including existing tests. The Draw & Guess patch passed 75 targeted unit tests and 25 targeted database integration tests, including existing tests. Production migration checks confirmed all 512 Q&A questions and 500 game words have English translations. Manual UI testing was reported successful after both deployments. A full regression run after these two patches has not been recorded.

### Unit & Component Testing

- Input validation and error mapping.
- API client behavior.
- React Query cache management and invalidation.
- Subscription expiration and premium entitlement utilities.
- Payment processing and webhook behavior.
- React component interactions.
- Realtime subscription lifecycle and cleanup using mocks.

### Database Integration Testing

Integration tests run against a local Supabase environment with actual PostgreSQL operations.

Coverage includes:

- Authentication and relationship membership boundaries.
- Row Level Security and unauthorized access rejection.
- Shared goals, savings, notes, planner, and check-ins.
- Q&A answer privacy and bilingual RPC access boundaries.
- Locale selection, translation fallback, and answer-draft preservation.
- Interactive game database workflows, bilingual guess validation, and secret-word access restrictions.
- AI and debate authorization.
- Subscription activation, expiration, and personalization entitlements.
- Atomic AI Assistant quota enforcement, concurrent requests, subscription upgrades, and usage retention after conversation deletion.

### Edge Function Authorization Testing

Four runtime-enabled integration tests exercise direct requests to the local AI Edge Functions, including rejection of unauthorized conversation access, cross-relationship debate access, and Free-tier AI Assistant requests before provider invocation.

### End-to-End Testing

Playwright tests execute user workflows in a real Chromium browser.

Covered scenarios include:

- Guest redirects and protected routes.
- Authentication validation.
- Relationship onboarding.
- Two-account relationship pairing.
- Authenticated feature navigation.
- Indonesian and English login localization.
- Mobile viewport usability.
- Subscription hydration regression testing.

### Unit Test Coverage

| Metric | Coverage |
|---|---:|
| Statements | 33.67% |
| Branches | 27.26% |
| Functions | 34.39% |
| Lines | 33.34% |

Coverage was measured using the V8 coverage provider after Batch 6. The report reflects unit testing only and excludes database integration and browser-based E2E execution.

Testing prioritizes business-critical logic, authorization boundaries, payment processing, and regression prevention. Broader UI component coverage remains an area for future improvement.

---

## Security & Reliability

Security and reliability improvements implemented throughout development include:

- Relationship-scoped database access policies.
- Unauthorized data access regression tests.
- Server-side payment verification.
- Idempotent subscription settlement.
- Restricted subscription activation.
- Database-level premium entitlement enforcement.
- Trial eligibility and subscription expiration handling.
- AI and debate authorization safeguards at the Edge Function boundary.
- Atomic database-backed AI Assistant daily quotas resistant to concurrent requests and conversation deletion.
- Restricted access to Draw & Guess secret-word metadata.
- Input validation through Zod.
- Multi-tab screen-time coordination.
- React hydration mismatch remediation.
- Dependency vulnerability remediation.

### Quality Gate

| Check | Latest Recorded Result |
|---|---|
| Automated tests | 1,238 passed across validation runs |
| TypeScript validation | Passed |
| Production build | Passed |
| ESLint errors | 0 |
| NPM dependency audit | 0 known vulnerabilities |
| Production dependency audit | 0 known vulnerabilities |
| Git diff validation | Passed |

These results reflect the localization, AI backend hardening, and targeted Q&A and Draw & Guess validation cycles, except for dependency audit results recorded during Batch 7. They are not a guarantee of complete security or defect-free behavior.

---

## Engineering Workflow

Development follows an incremental, test-driven quality assurance workflow:

1. Define a focused implementation or testing milestone.
2. Create a dedicated Git feature branch.
3. Implement tests and necessary application improvements.
4. Execute targeted regression tests.
5. Validate integration tests, TypeScript, linting, and production builds.
6. Commit changes with descriptive commit messages.
7. Push changes and open a Pull Request.
8. Review automated CI checks before merging into the main branch.

Seven structured testing and hardening batches have been completed and merged, covering authentication, core features, interactive features, AI functionality, subscription management, Realtime hooks, and browser-based testing.

GitHub Actions provides automated CI validation. Playwright E2E tests currently run locally.

---

## Local Development

### Prerequisites

- Node.js and npm
- Git
- Docker
- Supabase CLI

### Installation

```bash
git clone https://github.com/farelkdhfi/duonear.git
cd duonear
npm ci
```

Configure the required environment variables for Supabase, AI providers, and payment integration before running the application.

Never commit environment files containing credentials or service-role keys.

### Start the Local Backend

```bash
npx supabase start
```

### Start the Development Server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

---

## Running Tests

### Unit Tests

```bash
npm run test:unit
```

### Integration Tests

```bash
npm run test:integration
```

### Full Unit & Integration Regression

```bash
npm run test:all
```

### Edge Function Authorization Tests

With local Supabase running, start the Edge Runtime in a separate terminal:

```bash
npx supabase functions serve
```

Run the opt-in suite in PowerShell:

```powershell
$env:DUONEAR_TEST_EDGE = "1"
npm run test:integration -- src/tests/integration/ai-edge-authorization.test.ts
Remove-Item Env:DUONEAR_TEST_EDGE
```

### Code Coverage

```bash
npm run test:coverage
```

### End-to-End Tests

Install the Chromium browser:

```bash
npx playwright install chromium
```

Run the E2E suite:

```bash
npm run test:e2e
```

Open the browser test report:

```bash
npx playwright show-report
```

The E2E runner uses a local Supabase environment and isolated test accounts. Integration and E2E tests should not be executed against production user data.

### Additional Quality Checks

```bash
npm run lint
npm run typecheck
npm run build
npm audit
```

---

## Future Improvements

- Expanded Supabase Edge Function testing with mocked AI providers and successful bilingual response scenarios.
- Server-side AI Debate request-frequency enforcement.
- Further localization of database-backed content where appropriate.
- Expanded automated live multi-client Realtime synchronization testing.
- Expanded browser-level CRUD and user journey coverage.
- Playwright integration into GitHub Actions.
- Additional UI component and accessibility testing.
- Further performance optimization and lint warning remediation.
- Production observability and operational reliability improvements.

---

## Live Demo

**Experience DUONEAR:** https://duonear.com

---

## Author

Developed by [farelkdhfi](https://github.com/farelkdhfi).

DUONEAR reflects an end-to-end approach to full-stack product development, combining user-centered design, relational database engineering, AI integration, payment processing, security boundaries, automated testing, and maintainable application architecture.