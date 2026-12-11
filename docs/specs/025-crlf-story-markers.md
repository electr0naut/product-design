# CRLF Story Markers Specification

## Problem
Since inputs are read as raw bytes (`read_text` decodes `read_bytes()`), a story response saved with Windows line endings keeps `\r\n`. The line-anchored `STORY_MARKER` pattern does not match `<!-- story: US-001 -->\r`, so the marker count disagrees with the loose `STORY_MARKER_LIKE` count and the whole response is rejected as "Malformed story marker". On Windows this breaks the documented recovery path (save the response, fix it, re-import with `--response`), because Notepad and the scripts' own `write_text` save `\r\n`. `test_prompt_only_and_response_import` fails on Windows for this reason.

## Scope
`split_stories` converts `\r\n` to `\n` before matching markers, so a CRLF response splits exactly like the same response with LF endings.

## Non-goals
Changing how inputs are read or hashed, normalising lone `\r`, accepting markers that are not on their own line, or changing how story files are written.

## Invariants
- A CRLF response and its LF equivalent produce identical story chunks.
- Malformed or embedded markers are still rejected, and a rejected import still leaves existing story files unchanged (spec 001).
- Live `claude -p` output, which arrives with LF endings, is unaffected.

## Acceptance criteria
- [x] `split_stories` returns the same chunks for CRLF and LF input, fenced or not.
- [x] `generate_stories.py --response` imports a response file saved with CRLF and writes the expected story files.
- [x] `test_prompt_only_and_response_import` passes on Windows.

## Test plan
- Unit tests: `test_split_stories_accepts_windows_line_endings`.
- Integration/CLI tests: `test_response_saved_with_windows_line_endings_imports` writes CRLF bytes explicitly, so it fails before the fix on every OS, not only on Windows.
- Fixtures or property tests: none.

## Rollout and rollback
None. Responses that were rejected only because of CRLF now import; nothing that imported before changes.
