# Backlog Buildability Checks Specification

## Problem

A trial run of the whole pipeline on a sample product (2026-11-28) produced a
backlog that passed `validate_backlog.py` and could not be built:

- stories used a table or component that a later story in the build order
  creates, because only declared `depends_on` links are checked;
- 60 of 66 stories were Must for a one-developer pilot, so priority carried no
  information and nothing forced a cut;
- several stories were a spreadsheet, a document or a training pack, which a
  developer or coding agent cannot build or test.

## Scope

- Story frontmatter gains an optional `creates` list: the components, endpoints
  and data entities from the technical design that the story introduces.
- `check_backlog` adds two errors and two warnings (below).
- The BRD, PRD and story prompts and the story template ask for sized scope,
  software-only stories and the `creates` field.

## Non-goals

- Reading the technical design to find creators. Only what stories declare is
  checked.
- Judging from prose whether a story is software work.
- Parsing BRD requirement priorities.
- Changing the lock format or any existing check.

## Invariants

- A backlog without any `creates` field gets no new error.
- Component names are compared ignoring case and surrounding spaces.
- Existing errors, warnings, the build order and the lock are unchanged for a
  backlog that triggers none of the new checks.

## Acceptance criteria

- [ ] Error when a story lists in `components` a name that another story lists
      in `creates`, and does not depend on that story directly or through
      other stories: `US-023: uses PilotEvidence, which US-066 creates, but
      does not depend on it.`
- [ ] No such error for the creating story itself, or when the dependency is
      indirect.
- [ ] Error when two or more stories list the same name in `creates`:
      `PilotEvidence: created by more than one story (US-023, US-066).`
- [ ] Warning when a backlog of at least 10 stories has more than 60% of them
      at priority Must, giving the count and share.
- [ ] No Must-share warning below 10 stories or at exactly 60%.
- [ ] Warning when a story's `components` is empty: it names nothing from the
      technical design, so it may not be software work.
- [ ] With errors, `validate_backlog.py` exits 1 and writes no lock, as today.

## Test plan

- Unit tests: `shared/scripts/tests/test_backlog.py`, one behaviour per test.
- Integration/CLI tests: one run of `validate_backlog.py` on a backlog with a
  use-before-create error checks exit status 1 and that no lock is written.
- Fixtures or property tests: none.

## Rollout and rollback

Backlogs generated before this change have no `creates` field and are checked
as before, apart from the two new warnings. Rollback is reverting the commit.
