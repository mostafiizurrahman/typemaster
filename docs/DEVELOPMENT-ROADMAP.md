# TypeMaster Development Roadmap

The Master SRS is the long-term product reference. Build only one phase at a time; the next phase starts after its own prompt and acceptance criteria are supplied.

## Phase 1 — Foundation (current)

- Separate React/Vite frontend and Express/Prisma backend.
- Responsive Learn, Test, Practice, and Progress navigation.
- Homepage, live typing preview UI, basic dashboard, and route shells.
- PostgreSQL guest model and secure anonymous cookie session.
- Health endpoint and API/database documentation.

## Later phases — scope to be defined by their build prompts

The Master SRS describes possible future work: structured lessons, a full typing engine, result storage, practice, analytics, games, stories, achievements, and course assessments. Those features are not included in Phase 1. Phase-specific acceptance criteria will determine their order and scope.

## Phase completion checklist

1. Inspect the existing architecture and keep frontend/backend separate.
2. Implement only the supplied phase scope.
3. Run the phase acceptance checks and resolve failures.
4. Update the API, database, and project documentation affected by the phase.
5. Commit and push the completed phase to the configured GitHub repository.
6. Report files, features, verification, known limits, and separate run commands.
