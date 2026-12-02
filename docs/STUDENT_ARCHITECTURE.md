# CollabNet — Student-Side Architecture

## 1. How It Works
CollabNet connects all student features around one central profile document (`students/{uid}`) so data is never duplicated:
1. **Frontend (`frontend/`)** — React + Vite app[cite: 12]. `AuthContext.jsx` loads the student profile on sign-in, and `api.js` attaches the Firebase auth token to every backend API call.
2. **Backend (`backend/`)** — Express API[cite: 18]. Verifies tokens, enforces student role access, updates Firestore, and runs Gemini AI prompts on the server.
3. **Database (`firestore.rules`)** — Firebase Auth + Cloud Firestore[cite: 8, 18]. Stores user, team, project, and AI data with owner-only write rules.

---

## 2. Project File Structure & What Each File Does

### Frontend (`frontend/src/`)
```text
frontend/src/
├── config/
│   └── firebase.js                  # Connects frontend to Firebase Auth & Firestore
├── context/
│   ├── AuthContext.jsx              # Stores logged-in user, role, & shared studentProfile
│   └── NotificationContext.jsx      # Handles app-wide toast alerts
├── services/
│   ├── api.js                       # Axios client that auto-attaches Bearer auth token
│   ├── authService.js               # Login, signup, and logout functions
│   ├── studentService.js            # Profile, dashboard, & settings API/Firestore calls
│   ├── aiService.js                 # Career roadmap, portfolio builder, & copilot API calls
│   ├── teamService.js               # Find teammates, invites, teams, & projects API calls
│   └── eventService.js              # Opportunity feed & application API calls
├── components/layout/
│   ├── ProtectedRoute.jsx           # Blocks unauthenticated users
│   ├── RoleBasedRoute.jsx           # Restricts routes to role === 'student'
│   ├── StudentLayout.jsx            # Main student shell with sidebar + page outlet
│   └── Sidebar.jsx                  # Collapsible student navigation menu
├── features/student/pages/
│   ├── StudentOnboarding.jsx        # First-time academic & skill setup (min 3 skills)
│   ├── StudentDashboard.jsx         # Home overview, stats, & quick shortcuts
│   ├── StudentProfile.jsx           # View & edit student profile (Single Source of Truth)
│   ├── StudentPortfolio.jsx         # Public portfolio preview page
│   ├── TeammateDiscovery.jsx        # Search & match with peers by skills
│   ├── OpportunityFeed.jsx          # Browse & apply to hackathons/roles
│   ├── MyTeams.jsx                  # Manage teams & collaboration invites
│   ├── MyProjects.jsx               # Create & track team projects
│   └── StudentSettings.jsx          # Visibility toggles, notifications, & password reset
├── features/ai-hub/pages/
│   ├── CareerRoadmap.jsx            # AI career path & milestone checklist
│   ├── PortfolioBuilder.jsx         # AI bio/project enhancer & portfolio editor[cite: 9, 13]
│   ├── OpportunityEngine.jsx        # AI-ranked opportunity matching[cite: 13]
│   ├── CollaborationIntelligence.jsx# AI team compatibility insights[cite: 13]
│   └── ProjectCopilot.jsx           # AI project planning assistant[cite: 13]
└── routes.jsx                       # Maps all URLs to pages and layout guards[cite: 9, 12]

```

### Backend (`backend/src/`)



```text
backend/src/
├── config/
│   ├── firebaseAdmin.js             # Initializes Firebase Admin SDK for token/DB access[cite: 18]
│   └── gemini.js                    # Initializes Gemini AI client using backend .env key[cite: 18]
├── middleware/
│   ├── authMiddleware.js            # Verifies Bearer token & attaches req.user[cite: 19]
│   ├── domainCheck.js               # Checks institutional university email domain[cite: 19]
│   ├── requireRole.js               # Ensures user has the 'student' role[cite: 19]
│   └── errorHandler.js              # Catches errors & sends clean JSON error responses[cite: 19]
├── routes/
│   ├── studentRoutes.js             # /api/student/* endpoints (profile, teams, projects, etc.)[cite: 19]
│   └── aiRoutes.js                  # /api/ai/* endpoints (roadmap, portfolio, copilot)[cite: 19]
├── controllers/
│   ├── studentController.js         # Handles profile, dashboard, settings, & notifications[cite: 19]
│   ├── roadmapController.js         # Handles career roadmap generation & progress[cite: 19]
│   ├── portfolioController.js       # Handles portfolio data & AI text enhancement[cite: 19]
│   ├── matchController.js           # Handles teammate matching, invites, teams, & projects[cite: 19]
│   ├── eventController.js           # Handles opportunities & student applications[cite: 19]
│   └── copilotController.js         # Handles AI project copilot requests[cite: 19]
├── services/
│   └── geminiService.js             # Sends prompts to Gemini AI & parses structured JSON[cite: 20]
├── prompts/
│   ├── roadmapPrompt.js             # Prompt template for Career Roadmap[cite: 19]
│   ├── matchingPrompt.js            # Prompt template for Teammate & Opportunity matching[cite: 19]
│   ├── copilotPrompt.js             # Prompt template for Project Copilot[cite: 19]
│   └── certificatePrompt.js         # Prompt template for Certificate Scanner[cite: 19]
└── utils/
    ├── responseFormatter.js         # Formats all API responses into { success, data }[cite: 20]
    ├── jsonValidator.js             # Validates AI JSON outputs before returning[cite: 20]
    └── logger.js                    # Server request & error logging[cite: 20]

```

---

## 3. Important Rules for the Team

1. **Single Source of Truth (`students/{uid}`):**
* `students/{uid}` stores name, university, degree, semester, skills, tools, links, and settings.


* Other features (Roadmap, Portfolio, Teammates, Opportunities) read from `students/{uid}` instead of copying student info into their own collections.


2. **Firestore Collections & Naming:**
* Use `snake_case` plural for collections (`students`, `career_roadmaps`, `portfolios`, `opportunities`, `applications`, `collaboration_invites`, `teams`, `projects`, `notifications`) and `camelCase` for fields.
* User-specific docs use the user's `uid` as the document ID (`students/{uid}`, `career_roadmaps/{uid}`, `portfolios/{uid}`).


3. **Standard API Format (`/api/student/*` & `/api/ai/*`):**
* Success: `{ "success": true, "message": "...", "data": {} }`
* Error: `{ "success": false, "error": { "code": "ERROR_CODE", "message": "..." } }`
* Common status codes: `400` (invalid input), `401` (not logged in), `403` (wrong role/owner), `404` (not found), `409` (duplicate invite/application).


4. **Security & Secrets:**
* Never put `GEMINI_API_KEY` or `serviceAccountKey.json` in `frontend/`—keep them strictly in `backend/` and `.gitignore`.


* Backend routes always use `req.user.uid` from the verified Firebase token, never a `uid` sent in the request body.



```

```