# TypeMaster — Master Project Specification

## 1. Project Overview

Build a professional, modern, beginner-friendly typing learning platform named **TypeMaster**.

The primary goal is to teach users touch typing from absolute beginner level to advanced and professional level.

The platform must provide structured lessons, typing tests, personalized practice, performance analytics, typing games, and progress tracking.

The application must be simple to use, visually polished, responsive, accessible, and optimized for smooth typing interactions.

**Important:** This document is the permanent project reference (Master SRS), NOT a prompt to implement the entire application at once.

Develop the project phase by phase using the separate Phase Build Prompts.

Never attempt to implement all modules simultaneously.

## 2. Core Project Decisions

- Project name: TypeMaster
- Primary language: English
- Bangla typing: Future extension
- Account system: Guest only
- Login/Register: Not required
- Development approach: Phase by phase
- Architecture: Separate Frontend and Backend
- Database: PostgreSQL
- Lesson content: JSON files
- API architecture: REST API
- Primary device: Desktop/Laptop
- Mobile: Responsive browsing, with physical keyboard recommended for full typing lessons.

## 3. Technology Stack

### Frontend

- React.js
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- Framer Motion
- React Router
- TanStack Query
- Recharts

### Backend

- Node.js
- Express.js
- TypeScript
- PostgreSQL
- Prisma ORM
- Zod validation
- REST API
- Swagger/OpenAPI

### Infrastructure

- Frontend hosting: Vercel
- Backend hosting: Render or Railway
- Database hosting: PostgreSQL-compatible provider
- Version control: Git and GitHub

Do not combine frontend and backend into one application.

## 4. Project Structure

TypeMaster/
- frontend/
  - public/
  - src/
    - app/
    - components/
      - ui/
      - layout/
      - keyboard/
      - typing/
      - charts/
    - features/
      - dashboard/
      - learning/
      - typing-test/
      - practice/
      - games/
      - stories/
      - analytics/
      - achievements/
    - hooks/
    - services/
    - types/
    - utils/
- backend/
  - src/
    - config/
    - modules/
      - guest/
      - courses/
      - lessons/
      - typing-tests/
      - progress/
      - analytics/
      - achievements/
      - games/
    - middleware/
    - routes/
    - services/
    - validators/
    - app.ts
  - prisma/
    - schema.prisma
- docs/
  - SRS.md
  - API-DOCUMENTATION.md
  - DATABASE-SCHEMA.md
  - DEVELOPMENT-ROADMAP.md
- README.md

Keep frontend and backend independently installable and runnable.

## 5. Main Navigation

Use only four primary navigation items:

1. Learn
2. Test
3. Practice
4. Progress

Additional sections:

- Games inside Practice.
- Stories inside Practice.
- Achievements inside Progress.
- Settings accessible through a secondary settings menu.

Do not add unnecessary navigation items.

## 6. Homepage Requirements

### New Guest

Show:
- TypeMaster branding.
- A short, clear introduction.
- A live typing preview box.
- Start Learning button.
- A simple feature overview.

### Returning Guest

Show:
- Welcome message.
- Continue Lesson button.
- Last completed lesson or current lesson.
- Small progress summary.

Do not overwhelm the homepage with multiple dashboard widgets.

## 7. Dashboard Requirements

Keep the dashboard minimal.

Display:
- One large Continue Learning card.
- Current WPM.
- Current Accuracy.
- Daily Goal.
- Weak Keys.

Avoid unnecessary charts and excessive widgets on the dashboard.

## 8. Learning Academy

Create an eight-stage English touch-typing curriculum.

Stage 1: Keyboard Foundation
Stage 2: Home Row Mastery
Stage 3: Full Alphabet
Stage 4: Sentence Builder
Stage 5: Numbers & Symbols
Stage 6: Speed Development
Stage 7: Professional Typing
Stage 8: Typing Mastery

Initially create approximately 10 lessons per stage.

Each lesson must have exactly three main sections:

1. Learn
2. Practice
3. Check

Lesson content must be stored in structured JSON files.

Each lesson should define:
- Lesson ID
- Stage ID
- Title
- Description
- Learning objectives
- Instructions
- Target keys
- Practice text
- Assessment text
- Recommended fingers
- Completion criteria

Lessons unlock progressively based on configurable assessment criteria.

## 9. Core Typing Engine

The typing engine must support:

- 15-second test
- 30-second test
- 60-second test
- 120-second test
- Word-count tests
- Quote tests
- Paragraph tests
- Custom text
- Numbers
- Punctuation
- Mixed content

Live statistics:
- Gross WPM
- Net WPM
- Accuracy
- Correct characters
- Incorrect characters
- Uncorrected errors
- Remaining time
- Progress

### WPM Definitions

Gross WPM:

Gross WPM = Total typed characters / (5 × elapsed minutes)

Net WPM:

Net WPM = max(0, Gross WPM − (Uncorrected errors / elapsed minutes))

Raw WPM is excluded from the initial version.

Use a consistent elapsed-time convention. For zero elapsed time, show zero rather than divide by zero.

### Accuracy

Accuracy = (Correct evaluated keystrokes / Total evaluated keystrokes) × 100

Total evaluated keystrokes = Correct + Incorrect.

Do not count Backspace, Shift, Ctrl, Arrow, or other control/navigation keys as evaluated character keystrokes.

Define input correction and error handling consistently across the application.

### Typing Engine Behavior

- Highlight correct characters.
- Highlight incorrect characters in red with an underline.
- Clearly highlight the current character.
- Show upcoming text.
- Support Backspace correction.
- Prevent duplicate result submission.
- Handle timer expiration consistently.
- Handle paste and unsupported input according to test-mode rules.
- Support keyboard input and composition events safely.

The typing engine calculation runs in the frontend for immediate feedback. The backend validates and stores submitted results.

## 10. Performance Data

### Per-second WPM Samples

Save one WPM sample for every elapsed test second.

Each sample contains:
- Test result ID
- Second
- WPM

Use these samples to generate result graphs.

### Bigram Timing

Record the time interval between consecutive evaluated character inputs.

Each timing record contains:
- Guest ID
- Test result ID
- Previous key
- Current key
- Interval in milliseconds

Use aggregated timing data to detect slow key combinations.

Avoid storing unnecessary raw text or sensitive typing content.

## 11. Virtual Keyboard

Include:
- Standard US QWERTY layout.
- Finger color coding.
- Left-hand and right-hand distinction.
- Correct finger guidance.
- Active key highlighting.
- Home-row highlighting.
- Smooth animations.

## 12. Smart Practice

Include:
- Weak key detection.
- Slow bigram detection.
- Repeated error detection.
- Weak word combinations.
- Punctuation practice.
- Number practice.
- Custom practice.

Generate progressive drills:

Keys → Combinations → Words → Sentences → Assessment.

## 13. Games

Implement only these three games in the initial version:

1. Typing Race
2. Falling Words
3. Word Shooter

Typing performance must drive game scoring. Do not award scores based on random key presses.

## 14. Stories

Include:
- Short stories.
- Educational passages.
- Science and technology.
- History and geography.
- Vocabulary practice.

Support progressive reading and typing practice.

## 15. Progress and Analytics

Include:
- Daily WPM.
- Weekly WPM.
- Monthly WPM.
- Accuracy trends.
- Practice duration.
- Completed lessons.
- Test history.
- Weak key frequency.
- Slow bigram analysis.
- Improvement trends.

## 16. Gamification

Include:
- XP
- Levels
- Streaks
- Badges
- Daily goals
- Weekly challenges
- Personal bests
- Course completion awards

Only verified learning and practice activities should award XP.

## 17. Certificates

Certificates should require an actual course assessment.

Include:
- Guest-provided display name.
- Course name.
- Final WPM.
- Accuracy.
- Completion date.
- Unique certificate ID.

Do not award certificates merely for opening lessons or completing ordinary practice.

## 18. Guest System

No mandatory login or registration.

On the first visit:
- Create a random guest UUID.
- Register the guest with the backend.
- Issue a secure guest credential.
- Use an appropriate secure, HttpOnly, SameSite cookie.
- Authenticate subsequent API requests.

Store guest progress in PostgreSQL.

Use IndexedDB for optional offline caching.

Provide progress export/import and clear recovery guidance.

Do not claim automatic cross-device synchronization without a reliable guest recovery mechanism.

## 19. Database

Use PostgreSQL and Prisma.

The schema should support:
- Guests
- Courses
- Stages
- Lessons
- Lesson progress
- Typing test results
- Per-second WPM samples
- Bigram timing records
- Practice sessions
- Weak key statistics
- Game sessions
- Achievements
- XP transactions
- Daily goals
- Certificates

Lesson content remains in JSON files initially. Do not create an admin content management system.

## 20. UI/UX Requirements

Design style:
- Professional.
- Minimal.
- Modern.
- Clean typography.
- Consistent spacing.
- Clear visual hierarchy.
- Subtle animations.
- Responsive layouts.

### Focus Mode

When typing begins:
- Fade out unnecessary navigation.
- Fade out secondary statistics.
- Keep the typing area visually dominant.
- Preserve keyboard and screen-reader accessibility.

### Typing Smoothness

- Smooth caret movement.
- Automatic line scrolling.
- Stable layout without visual jumping.
- Smooth character highlighting.
- Correct characters should be easy to distinguish.
- Incorrect characters must use red plus underline.
- Respect reduced-motion preferences.

### Keyboard Shortcuts

Tab and Enter shortcuts must work only when the typing area is focused and must not interfere with normal page navigation.

Do not globally override browser keyboard behavior.

## 21. Accessibility

Aim for WCAG 2.2 AA where practical.

Include:
- Light and dark themes.
- Adjustable font size.
- High contrast.
- Reduced motion.
- Sound controls.
- Keyboard navigation.
- Screen-reader labels.
- Visible focus states.
- Responsive layout.

## 22. Security and Reliability

- Validate all API inputs.
- Use secure guest authentication.
- Apply rate limiting.
- Prevent duplicate submissions.
- Handle errors consistently.
- Protect database access.
- Never expose server secrets in frontend code.
- Use environment variables.
- Add appropriate logging.
- Avoid trusting client-submitted performance results without validation.

## 23. Development Rules

This project must be developed phase by phase.

Never implement all modules in one attempt.

For each phase:

1. Inspect existing code.
2. Understand the current architecture.
3. Implement only the requested phase.
4. Keep frontend and backend separate.
5. Follow the established API contracts.
6. Test all new features.
7. Fix errors before finishing.
8. Update documentation.
9. Report completed work and remaining limitations.

Do not rewrite working code unnecessarily.

Do not use fake data as if it were real persistent data.

Do not leave important features as nonfunctional UI placeholders.

Do not begin the next phase until the current phase passes its acceptance criteria.

**This Master SRS is the permanent reference for all future TypeMaster development.**