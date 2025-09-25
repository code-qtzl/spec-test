# Tasks: Photo Album Organization Application

**Input**: Design documents from `/specs/001-build-an-application/`
**Prerequisites**: plan.md (template), spec.md (complete)

## Execution Flow (main)

```
1. Load plan.md from feature directory
   → If not found: ERROR "No implementation plan found"
   → Extract: tech stack, libraries, structure
2. Load optional design documents:
   → data-model.md: Extract entities → model tasks
   → contracts/: Each file → contract test task
   → research.md: Extract decisions → setup tasks
3. Generate tasks by category:
   → Setup: project init, dependencies, linting
   → Tests: contract tests, integration tests
   → Core: models, services, CLI commands
   → Integration: DB, middleware, logging
   → Polish: unit tests, performance, docs
4. Apply task rules:
   → Different files = mark [P] for parallel
   → Same file = sequential (no [P])
   → Tests before implementation (TDD)
5. Number tasks sequentially (T001, T002...)
6. Generate dependency graph
7. Create parallel execution examples
8. Validate task completeness:
   → All contracts have tests?
   → All entities have models?
   → All endpoints implemented?
9. Return: SUCCESS (tasks ready for execution)
```

## Format: `[ID] [P?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: Frontend structure with `src/`, `tests/` at repository root
- Vite build tool with vanilla HTML, CSS, JavaScript
- SQLite database for metadata storage

## Phase 3.1: Setup

- [x] T001 Create project structure with Vite and vanilla JavaScript setup
- [x] T002 Initialize package.json with Vite, SQLite dependencies (better-sqlite3, vitest)
- [x] T003 [P] Configure ESLint and Prettier for code quality
- [x] T004 [P] Create index.html with basic app structure in root
- [x] T005 [P] Setup SQLite database schema in src/database/schema.sql

## Phase 3.2: Tests First (TDD) ⚠️ MUST COMPLETE BEFORE 3.3

**CRITICAL: These tests MUST be written and MUST FAIL before ANY implementation**

- [x] T006 [P] Integration test for album creation and date grouping in tests/integration/test_album_grouping.js
- [x] T007 [P] Integration test for drag-and-drop album reordering in tests/integration/test_drag_drop.js
- [x] T008 [P] Integration test for photo tile display within albums in tests/integration/test_photo_display.js
- [x] T009 [P] Integration test for photo import functionality in tests/integration/test_photo_import.js
- [x] T010 [P] Integration test for navigation between main page and albums in tests/integration/test_navigation.js
- [x] T011 [P] Unit test for photo metadata extraction in tests/unit/test_photo_metadata.js
- [x] T012 [P] Unit test for album persistence in tests/unit/test_album_persistence.js

## Phase 3.3: Core Implementation (ONLY after tests are failing)

- [x] T013 [P] Photo model class in src/models/Photo.js
- [x] T014 [P] Album model class in src/models/Album.js
- [x] T015 [P] Database service for SQLite operations in src/services/DatabaseService.js
- [x] T016 [P] Photo metadata service for EXIF extraction in src/services/PhotoMetadataService.js
- [x] T017 [P] Album service for grouping and persistence in src/services/AlbumService.js
- [x] T018 Main application class in src/App.js
- [x] T019 Album list component in src/components/AlbumList.js
- [x] T020 Album view component in src/components/AlbumView.js
- [x] T021 Photo tile component in src/components/PhotoTile.js
- [x] T022 Drag and drop handler in src/utils/DragDropHandler.js

## Phase 3.4: Integration

- [ ] T023 Initialize SQLite database connection and tables in src/database/init.js
- [ ] T024 Connect photo import to metadata extraction and database storage
- [ ] T025 Integrate drag-and-drop with album persistence
- [ ] T026 Connect album service with UI components
- [ ] T027 Add error handling for corrupted photos and missing metadata

## Phase 3.5: Polish

- [ ] T028 [P] CSS styling for responsive album grid in src/styles/albums.css
- [ ] T029 [P] CSS styling for photo tile interface in src/styles/photos.css
- [ ] T030 [P] CSS styling for drag-and-drop interactions in src/styles/interactions.css
- [ ] T031 [P] Performance optimization for large photo collections
- [ ] T032 [P] Accessibility improvements (ARIA labels, keyboard navigation)
- [ ] T033 [P] Unit tests for UI components in tests/unit/test_components.js
- [ ] T034 [P] Performance tests for album loading and thumbnail generation
- [ ] T035 [P] Create README.md with setup and usage instructions
- [ ] T036 Remove code duplication and refactor for maintainability

## Dependencies

- Setup (T001-T005) before everything
- Tests (T006-T012) before implementation (T013-T022)
- Models (T013-T014) before services (T015-T017)
- Services before UI components (T018-T021)
- Core implementation (T013-T022) before integration (T023-T027)
- Integration before polish (T028-T036)

## Parallel Example

```
# Launch setup tasks together:
Task: "Configure ESLint and Prettier for code quality"
Task: "Create index.html with basic app structure in root"
Task: "Setup SQLite database schema in src/database/schema.sql"

# Launch test tasks together:
Task: "Integration test for album creation and date grouping in tests/integration/test_album_grouping.js"
Task: "Integration test for drag-and-drop album reordering in tests/integration/test_drag_drop.js"
Task: "Integration test for photo tile display within albums in tests/integration/test_photo_display.js"
Task: "Integration test for photo import functionality in tests/integration/test_photo_import.js"
Task: "Integration test for navigation between main page and albums in tests/integration/test_navigation.js"

# Launch model tasks together:
Task: "Photo model class in src/models/Photo.js"
Task: "Album model class in src/models/Album.js"

# Launch service tasks together:
Task: "Database service for SQLite operations in src/services/DatabaseService.js"
Task: "Photo metadata service for EXIF extraction in src/services/PhotoMetadataService.js"
Task: "Album service for grouping and persistence in src/services/AlbumService.js"
```

## Notes

- [P] tasks = different files, no dependencies
- Verify tests fail before implementing
- Commit after each task
- Use vanilla JavaScript with minimal external dependencies
- SQLite database stores only metadata, not actual image files
- Focus on clean, maintainable code following constitutional principles

## Task Generation Rules

_Applied during main() execution_

1. **From Feature Spec**:
   - Each functional requirement → implementation task
   - Each user story → integration test [P]
   - Each entity → model creation task [P]
2. **From Technical Context**:
   - Vite setup → build configuration tasks
   - SQLite → database and service tasks
   - Vanilla JS → component-based architecture tasks
3. **Ordering**:
   - Setup → Tests → Models → Services → UI → Integration → Polish
   - Dependencies block parallel execution

## Validation Checklist

_GATE: Checked by main() before returning_

- [x] All functional requirements have corresponding implementation tasks
- [x] All user stories have integration tests
- [x] All entities have model tasks
- [x] All tests come before implementation
- [x] Parallel tasks truly independent
- [x] Each task specifies exact file path
- [x] No task modifies same file as another [P] task
- [x] TDD approach maintained throughout
- [x] Constitutional principles (code quality, testing, UX, performance) addressed
