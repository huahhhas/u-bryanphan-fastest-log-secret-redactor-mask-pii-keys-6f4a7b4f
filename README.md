# u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f

[![make.fun · u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/huahhhas/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/huahhhas/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

Fastest Log Secret Redactor: mask API keys (`[KEY]`), email addresses
(`[EMAIL]`) and 16-digit card numbers (`[CARD]`) in a log, in that order,
leaving every other byte untouched.

## How it is fast

The three patterns name only ASCII characters, so the log is handled as a
latin1 string (one character per byte): no UTF-8 decode/encode, multi-byte
characters pass through byte-for-byte, and every byte of one is a non-word
character for the card pattern's `\b`, exactly as the decoded character is.

Keys and cards use the brief's own regular expressions, which V8 scans for
quickly. The email pattern is the slow one as a regex — it retries its local
part at almost every word character (about 64 ms of the reference's roughly
83 ms of work on the 1.8 MB practice log) — so emails are found by scanning
for `@` with `indexOf` and expanding outwards (about 2 ms), reproducing the
regex's leftmost, greedy match exactly: the local part is the maximal run of
local characters before the `@`, and the match ends at the rightmost domain
dot preceded by at least one domain character and followed by at least two
letters, taking every consecutive letter after it.

`main.ts` is a one-line shim importing `main.mjs`, which also keeps the
TypeScript loader's parse work to a minimum.

Verified byte-for-byte against all four public examples, and the email pass
was fuzzed against the brief's regex on 20,000 generated tricky inputs
(keys inside words and emails, second `@`, digits after a TLD, cards glued
to emails, non-ASCII neighbours) with no mismatch.

## Run it

```sh
node main.ts   # reads $MAKEFUN_INPUT_DIR/<id>.in (default /input),
               # writes $MAKEFUN_OUTPUT_DIR/<id>.out (default /output)
```
