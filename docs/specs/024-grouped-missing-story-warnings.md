# Grouped Missing-Story Warnings Specification

## Problem
After generating one epic, `validate_backlog.py` printed one warning per PRD story that had no story file yet. A real 61-story PRD with only E01 generated produced 55 identical lines, which buried any warning that needed attention.

## Scope
Replace the per-story "in the PRD story map but has no story file yet" warning with one warning per epic. Each lists how many stories are missing and their IDs, with consecutive IDs collapsed into ranges, for example `E03: 8 stories have no story file yet (US-010 to US-016, US-020).` An epic with one missing story reads `E02: US-003 has no story file yet.` Missing stories outside any epic are grouped under `Stories outside an epic`.

## Non-goals
Changing which stories count as missing, the `planned` coverage data, the coverage matrix in `traceability.md`, error/warning severity, or exit status.

## Invariants
- A missing story file remains a warning, never an error; `--strict` still fails on it.
- Every missing story ID still appears in the output exactly once.
- Epics are reported in PRD story-map order; IDs within an epic in numeric order.

## Acceptance criteria
- [x] Several missing stories in one epic produce one warning with collapsed ranges.
- [x] A single missing story produces the singular form.
- [x] Requirements covered only by missing stories are still reported as planned, not as errors.

## Test plan
- Unit tests: `test_missing_story_files_are_warnings` (singular form, planned coverage) and `test_missing_story_files_are_grouped_per_epic` (ranges and a gap) in `shared/scripts/tests/test_backlog.py`.
- Integration/CLI tests: existing validator CLI tests; full `make check`.
- Fixtures or property tests: none.

## Rollout and rollback
None. Only warning text changes; anything parsing the old per-story warning line must match the new per-epic form.
