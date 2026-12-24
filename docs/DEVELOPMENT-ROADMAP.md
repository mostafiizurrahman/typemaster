# TypeMaster Development Roadmap

The Master SRS is the long-term product reference. Build only one phase at a time; the next phase starts after its own prompt and acceptance criteria are supplied.

## Phase 1 — Foundation

- Separate React/Vite frontend and Express/Prisma backend.
- Responsive Learn, Test, Practice, and Progress navigation.
- Homepage, live typing preview UI, basic dashboard, and route shells.
- PostgreSQL guest model and secure anonymous cookie session.
- Health endpoint and API/database documentation.

## Phase 2 — Core Engine + Learning Academy (complete)

- Live character-by-character engine with exact WPM/accuracy formulas, correction, timer, samples, and bigram timings.
- Finger-guided US QWERTY virtual keyboard and focus mode.
- Eight stages and 80 lessons loaded from JSON, with Learn, Practice, and Check sections.
- Guest progress, assessment completion, result persistence, and unlock criteria.
- Detailed routes, schema migration, and integration tests.

## Phase 3 — Smart Practice + Test Results (current)

- Timed tests at 15, 30, 60, and 120 seconds; exact word-count tests; quote, paragraph, custom, numbers, punctuation, and mixed prompts.
- Persistent test history and result pages with actual per-second samples, personal-best comparison, weak keys, and slow combinations.
- Data-derived weak-key, repeated-error, punctuation/number, bigram-speed, and bigram-accuracy analysis.
- Ordered Keys → Combinations → Words → Sentences → Assessment practice progression plus custom drills.
- Prisma migration and frontend/API integration coverage.

## Later phases — scope to be defined by their build prompts

The Master SRS describes possible future work including smart practice, games, stories, analytics, achievements, recovery/export, and certificates. Those features are not included in Phase 2. Phase-specific acceptance criteria will determine their order and scope.

## Phase completion checklist

1. Inspect the existing architecture and keep frontend/backend separate.
2. Implement only the supplied phase scope.
3. Run the phase acceptance checks and resolve failures.
4. Update the API, database, and project documentation affected by the phase.
5. Commit and push the completed phase to the configured GitHub repository.
6. Report files, features, verification, known limits, and separate run commands.
