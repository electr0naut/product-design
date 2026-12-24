# Existing test lines the second fix round changes (permitted 2026-12-11)

Permitted by Ubay Gonzalez on 2026-12-11 ("Yes, permit"). Made from the reference changes; each ticket draft names the same
lines. A line number is that of the file before the ticket. Lines with only `+` are added.

### FXL-87
- `i18n-catalog-bytes.check.js:9-10` — hashes of the two catalogue files with the new entries
  ```
  - ['en.js', 'fea3086968934f88ce413f6277e85048aa124143bb46b58b3d6c1ef5e58fdbb3'],
  - ['es.js', '789e8dc2b94ce955a869ff43d9c5d5d579d6285df5f345e418893e611d48f672'],
  + ['en.js', 'f11a52e0cdbf8d0870893d660c00380463aaae10c4c7b37d5c59c50181d8767a'],
  + ['es.js', '26d20b9abc1350cf1349b7236a535fd52ecd2622e8e36497ac3f2000262e467c'],
  ```
- `i18n.test.js:98-99` — hashes of the two catalogues with the new entries
  ```
  - ['en', 'bb69766efd6f47945e1d6e7959eb7c74d4eab0084497437d54e57d1420926c79'],
  - ['es', '8e43fee36157a1d3ec5682ebff1aea809105c41e7202b64c753ee0ab466af1f6'],
  + ['en', 'd2603768a50baf7214a5d4810fb5e249f2396592f08f14773dc01b1c759b51d6'],
  + ['es', '15885db39450819773b9325d2a3ce553cd35e6203067692fba85a525063250d7'],
  ```
- `limits.test.js:30-31` — a text over the byte limit is refused for its bytes, with the new text and no message count
  ```
  - ok: false, bytes: 10_485_761, messages: 0,
  - warning: "Log has 10485761 bytes and 0 message candidates; split the log into smaller chunks.",
  + ok: false, bytes: 10_485_761, messages: null,
  + warning: "Pasted text has 10485761 bytes; the limit is 10485760 bytes. Split it into smaller parts.",
  ```
- `limits.test.js:37-38` — a text over the byte limit is refused for its bytes, with the new text and no message count
  ```
  - ok: false, bytes: 10_485_761, messages: 0,
  - warning: "Log has 10485761 bytes and 0 message candidates; split the log into smaller chunks.",
  + ok: false, bytes: 10_485_761, messages: null,
  + warning: "Pasted text has 10485761 bytes; the limit is 10485760 bytes. Split it into smaller parts.",
  ```
- `shown-text-contract.test.js:27-28` — the same hashes, where this test puts them back to earlier ones
  ```
  - ['fea3086968934f88ce413f6277e85048aa124143bb46b58b3d6c1ef5e58fdbb3', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
  - ['789e8dc2b94ce955a869ff43d9c5d5d579d6285df5f345e418893e611d48f672', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
  + ['f11a52e0cdbf8d0870893d660c00380463aaae10c4c7b37d5c59c50181d8767a', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
  + ['26d20b9abc1350cf1349b7236a535fd52ecd2622e8e36497ac3f2000262e467c', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
  ```
- `shown-text-contract.test.js:31-32` — the same hashes, where this test puts them back to earlier ones
  ```
  - ['bb69766efd6f47945e1d6e7959eb7c74d4eab0084497437d54e57d1420926c79', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
  - ['8e43fee36157a1d3ec5682ebff1aea809105c41e7202b64c753ee0ab466af1f6', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
  + ['d2603768a50baf7214a5d4810fb5e249f2396592f08f14773dc01b1c759b51d6', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
  + ['15885db39450819773b9325d2a3ce553cd35e6203067692fba85a525063250d7', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
  ```
- `shown-text.test.js:101` — the number of entries of each catalogue
  ```
  - expect(entries).toHaveLength(264);
  + expect(entries).toHaveLength(265);
  ```

### FXL-88
- `filepage.test.js:after 23` — Close file and Cancel ask the worker to close; a clock the test moves
  ```
  + vi.useRealTimers();
  ```
- `filepage.test.js:after 26` — Close file and Cancel ask the worker to close; a clock the test moves
  ```
  + if (real) vi.useRealTimers(); else vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  ```
- `filepage.test.js:357` — Close file and Cancel ask the worker to close; a clock the test moves
  ```
  - expect(worker.terminate).toHaveBeenCalledOnce();
  + expect(worker.posts.at(-1)).toEqual({ type: 'close' });
  ```
- `filepage.test.js:487` — Close file and Cancel ask the worker to close; a clock the test moves
  ```
  - expect(worker.terminate).toHaveBeenCalledOnce();
  + expect(worker.posts.at(-1)).toEqual({ type: 'close' });
  ```
- `filepage.test.js:655` — Close file and Cancel ask the worker to close; a clock the test moves
  ```
  - expect(worker.terminate).toHaveBeenCalledOnce();
  + expect(worker.posts.at(-1)).toEqual({ type: 'close' });
  ```
- `fxl85-worker-lifecycle.test.js:after 18` — Close file and Cancel ask the worker to close; the next file replaces it; a clock the test moves
  ```
  + vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  ```
- `fxl85-worker-lifecycle.test.js:after 60` — Close file and Cancel ask the worker to close; the next file replaces it; a clock the test moves
  ```
  + vi.useRealTimers();
  ```
- `fxl85-worker-lifecycle.test.js:150` — Close file and Cancel ask the worker to close; the next file replaces it; a clock the test moves
  ```
  - test('test_worker_close_file_replaces_worker_immediately', async () => {
  + test('test_worker_close_file_asks_worker_to_close_and_next_file_replaces_it', async () => {
  ```
- `fxl85-worker-lifecycle.test.js:156-157` — Close file and Cancel ask the worker to close; the next file replaces it; a clock the test moves
  ```
  - const next = expectReplacement(old);
  - expect(next.posts).toEqual([]);
  + expect(old.posts.at(-1)).toEqual({ type: 'close' });
  + expect(events).toEqual(['construct']);
  ```
- `fxl85-worker-lifecycle.test.js:161` — Close file and Cancel ask the worker to close; the next file replaces it; a clock the test moves
  ```
  - expect(select(selected)).toBe(next);
  + const next = select(selected);
  + expect(expectReplacement(old)).toBe(next);
  ```
- `fxl85-worker-lifecycle.test.js:169` — Close file and Cancel ask the worker to close; the next file replaces it; a clock the test moves
  ```
  - test('test_worker_cancel_during_read_replaces_worker_immediately', async () => {
  + test('test_worker_cancel_during_read_asks_worker_to_close_and_next_file_replaces_it', async () => {
  ```
- `fxl85-worker-lifecycle.test.js:174-175` — Close file and Cancel ask the worker to close; the next file replaces it; a clock the test moves
  ```
  - const next = expectReplacement(old);
  - expect(next.posts).toEqual([]);
  + expect(old.posts.at(-1)).toEqual({ type: 'close' });
  + expect(events).toEqual(['construct']);
  ```
- `fxl85-worker-lifecycle.test.js:181` — Close file and Cancel ask the worker to close; the next file replaces it; a clock the test moves
  ```
  - expect(next.posts).toEqual([]);
  + expect(select(file('next.log'))).toBe(expectReplacement(old));
  ```
- `page-i18n.test.js:after 46` — no third worker after Close file; a clock the test moves
  ```
  + vi.useRealTimers();
  ```
- `page-i18n.test.js:after 51` — no third worker after Close file; a clock the test moves
  ```
  + vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  ```
- `page-i18n.test.js:271` — no third worker after Close file; a clock the test moves
  ```
  - expect(workers.map(worker => worker.posts.length)).toEqual([1, posts, 0]);
  + expect(workers.map(worker => worker.posts.length)).toEqual([1, posts]);
  ```

### FXL-89
- `i18n-catalog-bytes.check.js:9-10` — hashes of the two catalogue files with the new entries
  ```
  - ['en.js', 'f11a52e0cdbf8d0870893d660c00380463aaae10c4c7b37d5c59c50181d8767a'],
  - ['es.js', '26d20b9abc1350cf1349b7236a535fd52ecd2622e8e36497ac3f2000262e467c'],
  + ['en.js', 'e90c4e5afe96211f0222f13168b3c06aabf93ba0ff971846797c9cfb7bdfbd42'],
  + ['es.js', '71a4695cd8af0f8e67766ba24c9d30515b81dfed70e165e674db863b9324ba98'],
  ```
- `i18n.test.js:98-99` — hashes of the two catalogues with the new entries
  ```
  - ['en', 'd2603768a50baf7214a5d4810fb5e249f2396592f08f14773dc01b1c759b51d6'],
  - ['es', '15885db39450819773b9325d2a3ce553cd35e6203067692fba85a525063250d7'],
  + ['en', '8e22b678ac7e923f503a2290400a96d9728bcae9b89d07436248d1b399483b05'],
  + ['es', 'e8bb1c49a5d9c0f4d7b3b65b6707587d47a0fce1c6ff5984c96e90fe7760412c'],
  ```
- `shown-text-contract.test.js:27-28` — the same hashes, where this test puts them back to earlier ones
  ```
  - ['f11a52e0cdbf8d0870893d660c00380463aaae10c4c7b37d5c59c50181d8767a', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
  - ['26d20b9abc1350cf1349b7236a535fd52ecd2622e8e36497ac3f2000262e467c', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
  + ['e90c4e5afe96211f0222f13168b3c06aabf93ba0ff971846797c9cfb7bdfbd42', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
  + ['71a4695cd8af0f8e67766ba24c9d30515b81dfed70e165e674db863b9324ba98', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
  ```
- `shown-text-contract.test.js:31-32` — the same hashes, where this test puts them back to earlier ones
  ```
  - ['d2603768a50baf7214a5d4810fb5e249f2396592f08f14773dc01b1c759b51d6', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
  - ['15885db39450819773b9325d2a3ce553cd35e6203067692fba85a525063250d7', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
  + ['8e22b678ac7e923f503a2290400a96d9728bcae9b89d07436248d1b399483b05', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
  + ['e8bb1c49a5d9c0f4d7b3b65b6707587d47a0fce1c6ff5984c96e90fe7760412c', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
  ```
- `shown-text.test.js:101` — the number of entries of each catalogue
  ```
  - expect(entries).toHaveLength(265);
  + expect(entries).toHaveLength(267);
  ```

### FXL-90
- `i18n-catalog-bytes.check.js:9-10` — hashes of the two catalogue files with the new entries
  ```
  - ['en.js', 'e90c4e5afe96211f0222f13168b3c06aabf93ba0ff971846797c9cfb7bdfbd42'],
  - ['es.js', '71a4695cd8af0f8e67766ba24c9d30515b81dfed70e165e674db863b9324ba98'],
  + ['en.js', '798b5f6d001f6a31d6f41d3c17b47cbe33fd19fadcf55005ec609494d15db8fc'],
  + ['es.js', '7934035228876b941088e72680e0a074d2f59237563425a091a5acf5012daf74'],
  ```
- `i18n.test.js:98-99` — hashes of the two catalogues with the new entries
  ```
  - ['en', '8e22b678ac7e923f503a2290400a96d9728bcae9b89d07436248d1b399483b05'],
  - ['es', 'e8bb1c49a5d9c0f4d7b3b65b6707587d47a0fce1c6ff5984c96e90fe7760412c'],
  + ['en', '3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8'],
  + ['es', 'c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815'],
  ```
- `shown-text-contract.test.js:27-28` — the same hashes, where this test puts them back to earlier ones
  ```
  - ['e90c4e5afe96211f0222f13168b3c06aabf93ba0ff971846797c9cfb7bdfbd42', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
  - ['71a4695cd8af0f8e67766ba24c9d30515b81dfed70e165e674db863b9324ba98', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
  + ['798b5f6d001f6a31d6f41d3c17b47cbe33fd19fadcf55005ec609494d15db8fc', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
  + ['7934035228876b941088e72680e0a074d2f59237563425a091a5acf5012daf74', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
  ```
- `shown-text-contract.test.js:31-32` — the same hashes, where this test puts them back to earlier ones
  ```
  - ['8e22b678ac7e923f503a2290400a96d9728bcae9b89d07436248d1b399483b05', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
  - ['e8bb1c49a5d9c0f4d7b3b65b6707587d47a0fce1c6ff5984c96e90fe7760412c', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
  + ['3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
  + ['c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
  ```
- `shown-text.test.js:101` — the number of entries of each catalogue
  ```
  - expect(entries).toHaveLength(267);
  + expect(entries).toHaveLength(269);
  ```

### FXL-91
- `fxl85-policy.test.js:8` — the policy of the page
  ```
  - const policy = "default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
  + const policy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
  ```
- `fxl85-release.test.js:16` — the policy of the page
  ```
  - const policy = "default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
  + const policy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
  ```
- `page.test.js:14` — the policy of the page
  ```
  - expect(csp[0].getAttribute('content')).toBe("default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
  + expect(csp[0].getAttribute('content')).toBe("default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
  ```
- `static-checks.test.js:273` — the policy of the page
  ```
  - expect(html.split('\n')[3]).toBe(`  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`);
  + expect(html.split('\n')[3]).toBe(`  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`);
  ```

### FXL-92
- `filepage-display-limits.test.js:117` — the widest message that is still decoded has 100,000 fields
  ```
  - check(await open(file('wide.fix', wide(200014))), 2000, '198,014 more fields are not shown.');
  + check(await open(file('wide.fix', wide(100000))), 2000, '98,000 more fields are not shown.');
  ```
- `filepage-display-limits.test.js:120` — the widest message that is still decoded has 100,000 fields
  ```
  - check(workers.at(-1), 2000, 'No se muestran 198,014 campos más.');
  + check(workers.at(-1), 2000, 'No se muestran 98,000 campos más.');
  ```
- `i18n-catalog-bytes.check.js:9-10` — hashes of the two catalogue files with the new entries
  ```
  - ['en.js', '798b5f6d001f6a31d6f41d3c17b47cbe33fd19fadcf55005ec609494d15db8fc'],
  - ['es.js', '7934035228876b941088e72680e0a074d2f59237563425a091a5acf5012daf74'],
  + ['en.js', 'd81817aec4aa9f609085e6db14ab23cb36c33827f2b2a6e70709baac694669ae'],
  + ['es.js', 'f4190a220fe854129ea4e8bcc211bd3dd77e58f553189994fd9f364b27970a8b'],
  ```
- `i18n.test.js:98-99` — hashes of the two catalogues with the new entries
  ```
  - ['en', '3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8'],
  - ['es', 'c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815'],
  + ['en', 'f21fc870cc6c20bcb8f4ff838d630052c5817a4faaf707dbf5ada05d6d39c850'],
  + ['es', '199e37d7130e18332b00c74daf1f0cd819f29a3ca0576103da9b803c77365b72'],
  ```
- `page-display-limits.test.js:86-87` — the widest message that is still decoded has 100,000 fields
  ```
  - paste(wide(200014));
  - assertFieldNotice(2000, '198,014 more fields are not shown.');
  + paste(wide(100000));
  + assertFieldNotice(2000, '98,000 more fields are not shown.');
  ```
- `page-display-limits.test.js:89` — the widest message that is still decoded has 100,000 fields
  ```
  - assertFieldNotice(2000, 'No se muestran 198,014 campos más.');
  + assertFieldNotice(2000, 'No se muestran 98,000 campos más.');
  ```
- `present-display-limits.test.js:35-36` — the widest message that is still decoded has 100,000 fields
  ```
  - const result = analyse(wide(200014));
  - expect(result.decoded[0].fields).toHaveLength(200014);
  + const result = analyse(wide(100000));
  + expect(result.decoded[0].fields).toHaveLength(100000);
  ```
- `present-display-limits.test.js:39` — the widest message that is still decoded has 100,000 fields
  ```
  - expect(view.cards[0].moreFields).toBe('198,014 more fields are not shown.');
  + expect(view.cards[0].moreFields).toBe('98,000 more fields are not shown.');
  ```
- `shown-text-contract.test.js:27-28` — the same hashes, where this test puts them back to earlier ones
  ```
  - ['798b5f6d001f6a31d6f41d3c17b47cbe33fd19fadcf55005ec609494d15db8fc', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
  - ['7934035228876b941088e72680e0a074d2f59237563425a091a5acf5012daf74', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
  + ['d81817aec4aa9f609085e6db14ab23cb36c33827f2b2a6e70709baac694669ae', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
  + ['f4190a220fe854129ea4e8bcc211bd3dd77e58f553189994fd9f364b27970a8b', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
  ```
- `shown-text-contract.test.js:31-32` — the same hashes, where this test puts them back to earlier ones
  ```
  - ['3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
  - ['c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
  + ['f21fc870cc6c20bcb8f4ff838d630052c5817a4faaf707dbf5ada05d6d39c850', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
  + ['199e37d7130e18332b00c74daf1f0cd819f29a3ca0576103da9b803c77365b72', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
  ```
- `shown-text.test.js:101` — the number of entries of each catalogue
  ```
  - expect(entries).toHaveLength(269);
  + expect(entries).toHaveLength(274);
  ```
- `summary.test.js:224` — the longest decimal that is read has 64 characters
  ```
  - const tooLarge = `1${'0'.repeat(309)}`;
  + const tooLarge = `1${'0'.repeat(63)}`;
  ```
- `summary.test.js:230` — the longest decimal that is read has 64 characters
  ```
  - // A three-hundred-digit decimal is still a decimal, so it now sums exactly instead of being dropped.
  + // A decimal of sixty-four digits (the longest read) is still a decimal, so it sums exactly instead of being dropped.
  ```
- `summary.test.js:232` — the longest decimal that is read has 64 characters
  ```
  - rows: [row('IBM', metrics(4, `1${'0'.repeat(308)}7`, 3, 12, `5${'0'.repeat(308)}6`, 8))],
  + rows: [row('IBM', metrics(4, `1${'0'.repeat(62)}7`, 3, 12, `5${'0'.repeat(62)}6`, 8))],
  ```
- `summary.test.js:284` — the longest decimal that is read has 64 characters
  ```
  - const large = `1${'0'.repeat(308)}`;
  + const large = `1${'0'.repeat(63)}`;
  ```
- `summary.test.js:293` — the longest decimal that is read has 64 characters
  ```
  - expect(rows[0].buy.filledQty).toBe(`2${'0'.repeat(308)}`);
  + expect(rows[0].buy.filledQty).toBe(`2${'0'.repeat(63)}`);
  ```

## Added on 2026-12-11, after FXL-87 landed

Permitted by Ubay Gonzalez on 2026-12-11 ("Yes, permit"), after FXL-89 blocked: tests FXL-87 added pin the
catalogue size and hashes, and one counts `splitMessages` calls. Checked on the reference changes of FXL-89,
FXL-90 and FXL-92 with the landed FXL-87 and FXL-88 tests.

### FXL-89 (added)
- `fxl87-catalog.test.js:10,12,17` — the two catalogue hashes and the number of entries
  ```
  - 'd2603768a50baf7214a5d4810fb5e249f2396592f08f14773dc01b1c759b51d6'],
  - '15885db39450819773b9325d2a3ce553cd35e6203067692fba85a525063250d7'],
  - expect(keys).toHaveLength(265);
  + '8e22b678ac7e923f503a2290400a96d9728bcae9b89d07436248d1b399483b05'],
  + 'e8bb1c49a5d9c0f4d7b3b65b6707587d47a0fce1c6ff5984c96e90fe7760412c'],
  + expect(keys).toHaveLength(267);
  ```

### FXL-90 (added)
- `fxl87-catalog.test.js:10,12,17` — the two catalogue hashes and the number of entries
  ```
  - '8e22b678ac7e923f503a2290400a96d9728bcae9b89d07436248d1b399483b05'],
  - 'e8bb1c49a5d9c0f4d7b3b65b6707587d47a0fce1c6ff5984c96e90fe7760412c'],
  - expect(keys).toHaveLength(267);
  + '3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8'],
  + 'c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815'],
  + expect(keys).toHaveLength(269);
  ```

### FXL-92 (added)
- `fxl87-catalog.test.js:10,12,17` — the two catalogue hashes and the number of entries
  ```
  - '3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8'],
  - 'c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815'],
  - expect(keys).toHaveLength(269);
  + 'f21fc870cc6c20bcb8f4ff838d630052c5817a4faaf707dbf5ada05d6d39c850'],
  + '199e37d7130e18332b00c74daf1f0cd819f29a3ca0576103da9b803c77365b72'],
  + expect(keys).toHaveLength(274);
  ```
- `fxl87-paste-page.test.js:67` — removed; the paste no longer calls `splitMessages`
  ```
  - expect(splitMessages).toHaveBeenCalledTimes(1);
  ```

## Added on 2026-12-12, after FXL-89 landed

Permitted by Ubay Gonzalez on 2026-12-12 ("Yes, permit"): a test FXL-89 added pins the catalogue size and
hashes. Checked on the reference changes of FXL-90 and FXL-92 with the landed FXL-89 tests.

### FXL-90 (added 2026-12-12)
- `fxl89-catalog.test.js:18,20,21` — the number of entries and the two catalogue hashes
  ```
  - expect(keys).toHaveLength(267);
  - expect(digest(en)).toBe('8e22b678ac7e923f503a2290400a96d9728bcae9b89d07436248d1b399483b05');
  - expect(digest(es)).toBe('e8bb1c49a5d9c0f4d7b3b65b6707587d47a0fce1c6ff5984c96e90fe7760412c');
  + expect(keys).toHaveLength(269);
  + expect(digest(en)).toBe('3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8');
  + expect(digest(es)).toBe('c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815');
  ```

### FXL-92 (added 2026-12-12)
- `fxl89-catalog.test.js:18,20,21` — the number of entries and the two catalogue hashes
  ```
  - expect(keys).toHaveLength(269);
  - expect(digest(en)).toBe('3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8');
  - expect(digest(es)).toBe('c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815');
  + expect(keys).toHaveLength(274);
  + expect(digest(en)).toBe('f21fc870cc6c20bcb8f4ff838d630052c5817a4faaf707dbf5ada05d6d39c850');
  + expect(digest(es)).toBe('199e37d7130e18332b00c74daf1f0cd819f29a3ca0576103da9b803c77365b72');
  ```
