# Student Profile Visibility & Privacy Controls

## 1. Visibility Audience Levels

Each student controls their profile audience via `students/{uid}.privacy.profileVisibility` (mirrored to `user_settings/{uid}`):

| Level | Who Can Access | Included in Teammate Discovery |
| :--- | :--- | :--- |
| `edu_only` *(default)* | Authenticated students with verified institutional emails (`.edu`, `.edu.pk`, `.ac.uk`) + profile owner | Yes (when `discoverable: true`) |
| `public` | All authenticated CollabNet users (students and organizations) + profile owner | Yes (when `discoverable: true`) |
| `private` | Profile owner only (`403 Forbidden` to all other users) | Never (`discoverable` forced to `false`) |

## 2. Field Classification

### Always Private (Owner-Only)
- `email` (primary institutional login email)
- `privacy` configuration map and `user_settings/{uid}`
- `schemaVersion` and internal audit metadata

### Core Public/Peer Fields (Returned when audience check passes)
- `uid`, `fullName`, `name`, `photoUrl`, `headline`, `bio`
- `university`, `degree`
- `skills`, `tools`, `softSkills`, `interests`

### Opt-In Field Groups (Controlled in `/student/settings`)
- **`showAcademicDetails`** *(default: `true`)*: `semester`, `graduationYear`
- **`showCareerDetails`** *(default: `true`)*: `careerGoals`, `experience`, `projectsSummary`, `certifications`, `availability`
- **`showSocialLinks`** *(default: `true`)*: `links.github`, `links.linkedin`, `links.portfolio`
- **`showContactInfo`** *(default: `false`)*: `alternateEmail`, `phone`

## 3. Enforcement Layers

1. **Firestore Security Rules (`firestore.rules`)**: Direct client reads on `/students/{userId}` and `/user_settings/{userId}` are restricted strictly to `request.auth.uid == userId`. Unauthorized client queries are rejected with `permission-denied`.
2. **Backend API Sanitization (`backend/src/utils/profilePrivacy.js`)**:
   - `GET /api/students/:id`: Owner-only full profile retrieval.
   - `GET /api/students/:id/public`: Enforces audience checks and strips hidden/non-consented fields before returning JSON.
   - `GET /api/students/discover`: Filters out `private` and `discoverable: false` accounts and returns sanitized peer profiles.
   - `GET` / `PATCH /api/students/:id/privacy`: Reads and updates visibility settings atomically across `students/{uid}` and `user_settings/{uid}`.