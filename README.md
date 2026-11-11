# CollabNet Update

Collaborators:
- Maheen Zahra
- Meerab Nadeem
- Roya Haroon

CollabNet: Intelligent Student Collaboration & Opportunity Platform

This project aims to create a comprehensive platform dedicated to enhancing academic and career collaboration among university students, student organizations, and recruiters. Developed using React, Node.js, Express, Firebase, and Google Gemini AI, the platform serves as a centralized hub where users can:

* Discover compatible teammates and project partners using AI-driven skill matching.
* Access university-verified student profiles and domain-authenticated communities.
* Plan project milestones, track roadmaps, and bridge skill gaps with an interactive AI Copilot.
* Explore student organization events, society hubs, and dynamic registration opportunities.
* Build and showcase verified interactive portfolios and technical credentials.

By utilizing modern web and generative AI technologies, this project provides a scalable and intelligent solution that addresses the collaboration challenges faced by students, campus communities, and industry partners.

## Organization profiles

Organization registration creates a Firebase Authentication account and saves its validated profile in Firestore at `organizations/{uid}`, where `uid` is the authenticated account's Firebase UID. The backend assigns the organization role while preserving other custom claims. Existing organization users can update the same profile.

Configure the backend with `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` in its environment. Configure the frontend Firebase web app with its `VITE_FIREBASE_*` settings. Never put the Admin SDK service-account key in frontend configuration.
