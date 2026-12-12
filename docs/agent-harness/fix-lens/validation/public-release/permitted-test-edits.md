
### FXL-81

- `i18n-catalog-bytes.check.js:9-10` — hashes of the two catalogue files with the eleven new entries
  ```
  - ['en.js', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
  - ['es.js', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
  + ['en.js', 'fea3086968934f88ce413f6277e85048aa124143bb46b58b3d6c1ef5e58fdbb3'],
  + ['es.js', '789e8dc2b94ce955a869ff43d9c5d5d579d6285df5f345e418893e611d48f672'],
  ```
- `i18n.test.js:98-99` — hashes of the two catalogues with the eleven new entries
  ```
  - ['en', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
  - ['es', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
  + ['en', 'bb69766efd6f47945e1d6e7959eb7c74d4eab0084497437d54e57d1420926c79'],
  + ['es', '8e43fee36157a1d3ec5682ebff1aea809105c41e7202b64c753ee0ab466af1f6'],
  ```

### FXL-82

- `render.test.js:2496` — notes and rules are those of the sessions of the shown page (O1.3): page 1 has sessions 1 to 200 and the pair EARLY, page 7 has sessions 1,201 to 1,250 and the pair LATE
  ```
  - for (const [view, range, count] of [[{}, '1 to 200', 200], [{ sessionPage: 7 }, '1,201 to 1,250', 50]]) {
  + for (const [view, range, count, from, pair] of [[{}, '1 to 200', 200, 0, 0], [{ sessionPage: 7 }, '1,201 to 1,250', 50, 1200, 1]]) {
  ```
- `render.test.js:2501` — notes and rules are those of the sessions of the shown page (O1.3): page 1 has sessions 1 to 200 and the pair EARLY, page 7 has sessions 1,201 to 1,250 and the pair LATE
  ```
  - 'pager session-pager', 'session-table', ...expectedNotes.map(() => 'note session-note'), 'pair-rule', 'pair-rule',
  + 'pager session-pager', 'session-table', ...Array.from({ length: count }, () => 'note session-note'), 'pair-rule',
  ```
- `render.test.js:2503-2505` — notes and rules are those of the sessions of the shown page (O1.3): page 1 has sessions 1 to 200 and the pair EARLY, page 7 has sessions 1,201 to 1,250 and the pair LATE
  ```
  - expect(texts(sessionNotes())).toEqual(expectedNotes);
  - expect(texts(all('.pair-rule > .pair-text'))).toEqual(expectedRules);
  - expect(texts(all('.pair-rule > .pair-switch'))).toEqual(['Read as one session', 'Read as one session']);
  + expect(texts(sessionNotes())).toEqual(expectedNotes.slice(from, from + count));
  + expect(texts(all('.pair-rule > .pair-text'))).toEqual([expectedRules[pair]]);
  + expect(texts(all('.pair-rule > .pair-switch'))).toEqual(['Read as one session']);
  ```

### FXL-83

- `logic-i18n.test.js:896` — `from` holds the ten numbers the sentence names (O3.1); the sentence is unchanged
  ```
  - from: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] });
  + from: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] });
  ```
- `logic-i18n.test.js:975` — `from` holds the ten numbers the sentence names (O3.1); the sentence is unchanged
  ```
  - from: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] });
  + from: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] });
  ```
- `orderbook.test.js:442` — `from` holds the ten numbers the sentence names (O3.1); the sentence is unchanged
  ```
  - expect(wide.from).toEqual(Array.from({ length: 13 }, (_, index) => index + 1));
  + expect(wide.from).toEqual(Array.from({ length: 10 }, (_, index) => index + 1));
  ```
- `orderbook.test.js:482` — `from` holds the ten numbers the sentence names (O3.1); the sentence is unchanged
  ```
  - expect(finding.from).toHaveLength(9000);
  + expect(finding.from).toHaveLength(10);
  ```
- `timeline.test.js:645` — `gapFill(4, 6)` starts before the range 5 to 9 and now counts for 5 (O3.5)
  ```
  - expect(requestAt(events, 1).resend).toMatchObject({ resent: [], gapFilled: [[6, 9]], unanswered: [[5, 5]] });
  + expect(requestAt(events, 1).resend).toMatchObject({ resent: [], gapFilled: [[5, 9]], unanswered: [] });
  ```

### FXL-84

- `filepage.test.js:449` — an unexpected error is told in the page's words (G9)
  ```
  - expect(get('#file-note').textContent).toBe(message);
  + expect(get('#file-note').textContent).toBe('FIX Lens could not read the log because of an unexpected error.');
  ```
- `filework.test.js:258` — the reader stops counting one past the limit (O1.2)
  ```
  - const messages = Math.floor(bytes / line.length);
  + const messages = 500_001;
  ```
- `filework.test.js:320-321` — an unexpected error is told in the page's words (G9)
  ```
  - await failed({ type: 'view', id: 21 }, 'bad read 3');
  - } else await failed({ type: 'open', files: [broken] }, `bad read ${read}`,
  + await failed({ type: 'view', id: 21 }, 'unexpected error');
  + } else await failed({ type: 'open', files: [broken] }, 'unexpected error',
  ```
- `filework.test.js:736` — the reader stops counting one past the limit (O1.2)
  ```
  - aggregateRefusal(work, a.size + PIECE_BYTES, 400_000 + Math.floor(PIECE_BYTES / line.length));
  + aggregateRefusal(work, a.size + PIECE_BYTES, 500_001);
  ```
- `filework.test.js:959` — an unexpected error is told in the page's words (G9)
  ```
  - { type: 'failed', text: 'camera storage disconnected' },
  + { type: 'failed', text: 'FIX Lens could not read the log because of an unexpected error.' },
  ```
- `filework.test.js:1008` — the reader stops counting one past the limit (O1.2); the limit of the test is 3,000. Not on the first list: the reference build left this path uncounted. Found by the implementer of FXL-84, permitted by Ubay Gonzalez on 2026-12-09
  ```
  - expect(messages).toBe(2 + Math.floor((bytes - plain.size - timed(2, t1).length - 1) / line.length));
  + expect(messages).toBe(3001);
  ```
- `pieces.test.js:191` — the reader stops counting one past the limit (O1.2): the limit of the test is 5
  ```
  - const rejected = refusal(row.length * 8, 8);
  + const rejected = refusal(row.length * 8, 6);
  ```
- `pieces.test.js:206` — the reader stops counting one past the limit (O1.2): the limit of the test is 5
  ```
  - const rejected = refusal(first.length + last.length, 7);
  + const rejected = refusal(first.length + last.length, 6);
  ```

### FXL-85

- `filepage.test.js:170` — the worker is started with the page (O1.6): one worker, nothing sent to it
  ```
  - expect(workers).toHaveLength(0);
  + expect(workers.map(worker => worker.posts)).toEqual([[]]);
  ```
- `filepage.test.js:469` — the worker is started with the page (O1.6): one worker, nothing sent to it
  ```
  - expect(workers).toHaveLength(0);
  + expect(workers.map(worker => worker.posts)).toEqual([[]]);
  ```
- `filepage.test.js:487` — Close file ends the worker (O1.4) and a new one is started at once; the next file goes to the new one
  ```
  - expect(worker.terminate).not.toHaveBeenCalled();
  + expect(worker.terminate).toHaveBeenCalledOnce();
  ```
- `filepage.test.js:489-490` — Close file ends the worker (O1.4) and a new one is started at once; the next file goes to the new one
  ```
  - expect(choose(next)).toBe(worker);
  - expect(worker.posts.at(-1)).toEqual({ type: 'open', files: [next] });
  + const reopened = choose(next);
  + expect(reopened).not.toBe(worker);
  + expect(reopened.posts.at(-1)).toEqual({ type: 'open', files: [next] });
  ```
- `filepage.test.js:495` — Close file ends the worker (O1.4) and a new one is started at once; the next file goes to the new one
  ```
  - answer(worker, ready(worker), heartbeat('AFTER CLOSE'));
  + answer(reopened, ready(reopened), heartbeat('AFTER CLOSE'));
  ```
- `page-i18n.test.js:239-242` — a shown file is read again in the new language by the same worker (O1.6): no worker is ended and none is started; the page asked for before the change is answered first, as the worker does, and is not drawn
  ```
  - expect(old.terminate).toHaveBeenCalledOnce();
  - expect(workers).toHaveLength(2);
  - const next = workers[1];
  - expectOpen(next, selected, 'en');
  + expect(old.terminate).not.toHaveBeenCalled();
  + expect(workers).toHaveLength(1);
  + const next = old;
  + expect(next.posts.at(-1)).toEqual({ type: 'open', files: selected });
  + await present(old, stale, heartbeat('STALE WORKER'));
  + expect(get('#decode .card')).toBeNull();
  ```
- `page-i18n.test.js:249-250` — a shown file is read again in the new language by the same worker (O1.6): there is no retired worker whose answers could still arrive
  ```
  - old.emit({ type: 'failed', text: 'retired worker failed' });
  - await present(old, stale, heartbeat('STALE WORKER'));
  ```
- `page-i18n.test.js:271` — a read that is under way is still stopped by ending the worker, and Close file ends one too: three workers, the last with nothing sent to it
  ```
  - expect(workers).toHaveLength(2);
  + expect(workers.map(worker => worker.posts.length)).toEqual([1, posts, 0]);
  ```
- `page-i18n.test.js:335` — the worker is started with the page (O1.6): one worker, nothing sent to it
  ```
  - expect(workers).toHaveLength(0);
  + expect(workers.map(worker => worker.posts)).toEqual([[]]);
  ```
- `page.test.js:14` — the policy of the page has two more directives (G13)
  ```
  - expect(csp[0].getAttribute('content')).toBe("default-src 'self'; connect-src 'none'; form-action 'none'");
  + expect(csp[0].getAttribute('content')).toBe("default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
  ```
- `static-checks.test.js:273` — the policy of the page has two more directives (G13)
  ```
  - expect(html.split('\n')[3]).toBe(`  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; form-action 'none'">`);
  + expect(html.split('\n')[3]).toBe(`  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`);
  ```

### FXL-86

- `sessions.test.js:179-180` — two messages between equal CompIDs whose SubIDs are swapped go opposite ways (O3.9); counting both one way was the wrong answer the review found
  ```
  - expect(same.sessions[0].count).toEqual({ ab: 2, ba: 0 });
  - expect(memberships(same)).toEqual([[1, 'ab'], [1, 'ab']]);
  + expect(same.sessions[0].count).toEqual({ ab: 1, ba: 1 });
  + expect(memberships(same)).toEqual([[1, 'ab'], [1, 'ba']]);
  ```
