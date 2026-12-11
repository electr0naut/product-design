# CRLF Story Markers Specification

## Problem
Since inputs are read as raw bytes (`read_text` decodes `read_bytes()`), a story response saved with Windows line endings keeps `\r\n`. The line-anchored `STORY_MARKER` pattern does not match `<!-- story: US-001 -->\r`, so the marker count disagrees with the loose `STORY_MARKER_LIKE` count and the whole response is rejected as "Malformed story marker". On Windows this breaks the documented recovery path (save the response, fix it, re-import with `--response`), because Notepad and the scripts' own `write_text` save `\r\n`. `test_prompt_only_and_response_import` fails on Windows for this reason.

## Scope
`split_stories` converts `\r\n` to `\n` before matching markers, so a CRLF response splits exactly like the same response with LF endings. Because a newline then counts as whitespace, the marker pattern allows only spaces and tabs inside a marker (`[ \t]*` instead of `\s*`), so a marker must sit on one line, as the error message already states.

## Non-goals
Changing how inputs are read or hashed, normalising lone `\r`, accepting markers that are not on their own line, or changing how story files are written.

## Invariants
- A CRLF response and its LF equivalent produce identical story chunks.
- Malformed, embedded or multi-line markers are rejected, and a rejected import still leaves existing story files unchanged (spec 001).
- Live `claude -p` output, which arrives with LF endings, is unaffected.

## Acceptance criteria
- [x] `split_stories` returns the same chunks for CRLF and LF input, fenced or not.
- [x] `generate_stories.py --response` imports a response file saved with CRLF and writes the expected story files.
- [x] `test_prompt_only_and_response_import` passes on Windows.
- [x] A marker split across lines is rejected with LF and CRLF endings.

## Test plan
- Unit tests: `test_split_stories_accepts_windows_line_endings`, `test_split_stories_rejects_markers_split_across_lines`.
- Integration/CLI tests: `test_response_saved_with_windows_line_endings_imports` writes CRLF bytes explicitly, so it fails before the fix on every OS, not only on Windows.
- Fixtures or property tests: none.

## Rollout and rollback
Three compatibility effects, none needing a migration:
- Responses rejected only because of CRLF now import.
- A response with LF marker lines but CRLF inside a story body was already accepted. Its story text is now converted to LF before writing, so the written story bytes differ from before. On Windows this is a fix: `write_text` writes in text mode, which previously turned each kept `\r\n` into `\r\r\n`.
- A marker split across lines (for example `<!-- story:` on one line and `US-001 -->` on the next) was accepted with LF endings and is now rejected as malformed. Re-joining the marker onto one line and re-importing with `--response` fixes such a response.
