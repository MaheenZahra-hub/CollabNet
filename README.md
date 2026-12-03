# CollabNet

CollabNet is a full-stack student, organization, and administration collaboration platform built with React, Vite, Tailwind CSS, Node.js/Express, Firebase, and Gemini AI. It supports role-based authentication, university domain verification, opportunity and event management, teammate/project matching, portfolio building, and AI-assisted career and project tools.

---

## Key Features

- **Role-Based Access & Domain Verification:** Separate workflows and route guards for **Students**, **Organizations**, and **Admins** (`authMiddleware.js`, `domainCheck.js`, `requireRole.js`, `ProtectedRoute.jsx`, `RoleBasedRoute.jsx`).
- **Student Ecosystem & Collaboration:** Student onboarding, profile and privacy controls, opportunity feed, saved opportunities, application tracking, teammate discovery, team charters/invites, project tracking, shared portfolios, and notifications (`src/features/student/`).
- **Organization & Event Workflows:** Organization registration and approval flows, opportunity creation and applicant management, dynamic form building, event creation wizard, participant management, community hub posts, and automated event expiration (`src/features/organization/`, `organizationEventExpiration.js`).
- **AI Hub:** Career discovery quiz and recommendations, AI career roadmaps, skill gap visualization, certificate scanner, portfolio builder, project copilot, collaboration intelligence, and opportunity matching powered by Gemini (`src/features/ai-hub/`, `backend/src/services/geminiService.js`, `backend/src/prompts/`).
- **Admin Dashboard & Security Rules:** Administrative oversight, custom admin claim setup (`backend/scripts/setAdminClaim.js`), and Firestore security rules (`firestore.rules`).

---

## Project Structure

```text
.
├── backend/
│   ├── scripts/
│   │   └── setAdminClaim.js
│   ├── src/
│   │   ├── config/          # Firebase Admin, Gemini, and service account setup
│   │   ├── controllers/     # Request handlers for auth, students, orgs, AI, events, etc.
│   │   ├── middleware/      # Auth, role checks, domain validation, error handling
│   │   ├── models/          # Opportunity and saved opportunity models
│   │   ├── prompts/         # Prompt templates for Gemini AI features
│   │   ├── routes/          # Express API route definitions
│   │   ├── services/        # Business logic, matching, notifications, Gemini integration
│   │   └── utils/           # Validation, privacy, formatting, logging, org utilities
│   ├── test/              # Backend unit/service test suites
│   ├── package.json
│   └── server.js
├── docs/
│   ├── PROFILE_PRIVACY.md
│   └── STUDENT_ARCHITECTURE.md
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/      # Shared layout and UI components
│   │   ├── config/          # Client Firebase configuration
│   │   ├── context/         # Auth and notification React contexts
│   │   ├── features/        # Feature modules: admin, ai-hub, auth, organization, student
│   │   ├── models/          # Student data models and ecosystem helpers
│   │   ├── services/        # Frontend API and feature service clients
│   │   ├── styles/          # Global stylesheet (globals.css)
│   │   └── utils/           # Validators, formatters, constants, storage helpers
│   ├── test/              # Frontend test suite
│   ├── package.json
│   └── vite.config.js
├── firestore.rules
├── PR_Template.md
└── README.md

```

---

## Setup Instructions

### Prerequisites

* **Node.js** and **npm** installed
* A **Firebase** project (Authentication, Firestore, and a Firebase Admin service account key)
* A **Gemini API** key for AI Hub features

### 1. Clone the Repository

```bash
git clone <repository-url>
cd <repository-directory>

```

### 2. Backend Setup

1. Navigate to the `backend` directory and install dependencies:
```bash
cd backend
npm install

```


2. Configure environment variables and credentials:
* Create `backend/.env` with your server, Firebase, and Gemini configuration values.
* Place your Firebase service account JSON in `backend/src/config/serviceAccountkey.json` (or configure credentials as expected by `backend/src/config/firebaseAdmin.js`).
* Verify Gemini configuration in `backend/src/config/gemini.js`.


3. *(Optional)* Assign an admin claim to an admin user using `backend/scripts/setAdminClaim.js`.
4. Start the backend server:
```bash
node server.js

```


*(Check `backend/package.json` for any defined `start` or `dev` scripts.)*

### 3. Frontend Setup

1. Open a new terminal, navigate to `frontend`, and install dependencies:
```bash
cd frontend
npm install

```


2. Create `frontend/.env.local` with your client-side Firebase and API environment variables, and verify `frontend/src/config/firebase.js`.
3. Start the Vite development server:
```bash
npm run dev

```


*(Check `frontend/package.json` for build, lint, and preview scripts.)*

---

## Running Tests

### Backend Tests

From `backend/`, run the test files under `backend/test/`:

* `matchingService.test.js`
* `notificationService.test.js`
* `organizationActionValidation.test.js`
* `organizationApplication.test.js`
* `organizationApproval.test.js`
* `organizationEvent.test.js`
* `profilePrivacy.test.js`

### Frontend Tests

From `frontend/`, run the test suite under `frontend/test/` (`invitationModels.test.js`) according to the test runner configured in `frontend/package.json`.

---
