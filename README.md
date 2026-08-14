# 🚀 CollabNet

> An intelligent, domain-verified student collaboration platform powered by **React**, **Node.js**, **Firebase**, and **Google Gemini AI**.

---

## 📌 Overview

**CollabNet** bridges the gap between university students, student organizations, and recruiters. It features AI-powered teammate discovery, real-time collaboration tools, event management, skill-gap roadmaps, and verified student profiles.

---

## ✨ Core Features

- 👥 **AI Teammate Discovery & Smart Matching:** Match with compatible peers for projects, competitions, and hackathons using intelligent skill-gap analysis.
- 🎓 **Domain-Verified Profiles:** University domain verification to ensure trusted, academic-focused communities.
- 🤖 **AI Project Copilot & Career Roadmap:** Interactive AI assistance for project milestone planning and career skill acquisition.
- 🏢 **Organization & Event Hub:** Dynamic form builders, participant management, and community boards for student societies.
- 💼 **Interactive Student Portfolios:** Verified certificates and project showcases ready for industry opportunities.

---

## 🛠️ Tech Stack

### Frontend
- **Framework:** React 19 (Vite)
- **Styling:** Tailwind CSS v4
- **Routing:** React Router v7
- **Icons:** Lucide React
- **API & Services:** Axios, Firebase Client SDK

### Backend
- **Runtime:** Node.js (ES Modules)
- **Framework:** Express.js
- **AI Engine:** Google Gen AI SDK (`@google/genai`)
- **Database & Auth:** Firebase Admin SDK
- **Environment Management:** Dotenv, CORS

---

## 📁 Repository Structure

```text
collabnet/
├── frontend/                     # React Single Page Application (SPA)
│   ├── src/
│   │   ├── components/           # Reusable UI primitives & global layouts
│   │   ├── features/             # Feature-based domain modules
│   │   │   ├── ai-hub/           # AI matching, copilot, & roadmap tools
│   │   │   ├── auth/             # Login, registration, role management
│   │   │   ├── organization/     # Society hubs & event management
│   │   │   └── student/          # Student feeds, teams, & discovery
│   │   ├── context/              # Global React Context providers (Auth, Notifications)
│   │   ├── services/             # Axios API integration layer
│   │   └── styles/               # Global Tailwind CSS configurations
│   └── package.json
│
├── backend/                      # Express REST API & AI Service
│   ├── src/
│   │   ├── config/               # Gemini & Firebase Admin SDK setups
│   │   ├── controllers/          # API route controllers
│   │   ├── middleware/           # Auth tokens, error handling, domain verification
│   │   ├── prompts/              # Structured AI prompt templates
│   │   ├── routes/               # Express endpoint definitions
│   │   └── utils/                # Response formatters and loggers
│   └── package.json
│
├── .gitignore                    # Global ignore rules (secrets & node_modules)
└── README.md                     # Root project documentation