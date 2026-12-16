// Fastest Log Secret Redactor: mask API keys, emails and card numbers, in
// that order, leaving every other byte untouched.
//
// The three patterns name only ASCII characters, so the log is handled as a
// latin1 string (one character per byte): no UTF-8 decode/encode, multi-byte
// characters pass through byte-for-byte, and every byte of one is a non-word
// character for the card pattern's \b, exactly as the decoded character is.
//
// Keys and cards use the brief's own regular expressions (V8 scans for them
// quickly). The email pattern is the slow one as a regex -- it retries its
// local part at almost every word character -- so emails are found by
// scanning for '@' with indexOf and expanding outwards, which reproduces
// the regex's leftmost, greedy match exactly:
//   * the local part is the maximal run of local characters before the '@'
//     (a shorter one would need an earlier '@', which local characters
//     cannot contain), bounded by the end of the previous match;
//   * the domain is the maximal run of domain characters after the '@',
//     and the match ends at the rightmost dot in it that is preceded by at
//     least one domain character and followed by at least two letters,
//     taking every consecutive letter after that dot -- the same dot the
//     regex's backtracking reaches first.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const LOCAL = new Uint8Array(256);
const DOMAIN = new Uint8Array(256);
const LETTER = new Uint8Array(256);
for (let c = 0; c < 256; c++) {
  const alpha = (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
  const digit = c >= 48 && c <= 57;
  if (alpha) LETTER[c] = 1;
  if (alpha || digit || c === 46 || c === 95 || c === 37 || c === 43 || c === 45) LOCAL[c] = 1;
  if (alpha || digit || c === 46 || c === 45) DOMAIN[c] = 1;
}

function maskEmails(s) {
  const n = s.length;
  let parts = null;
  let last = 0; // copy from here
  let resume = 0; // a match may not start before here (end of previous match)
  let from = 0; // search for '@' from here
  for (;;) {
    const at = s.indexOf('@', from);
    if (at < 0) break;
    let start = at;
    while (start > resume && LOCAL[s.charCodeAt(start - 1)]) start--;
    if (start === at) { from = at + 1; continue; }
    let j = at + 1;
    while (j < n && DOMAIN[s.charCodeAt(j)]) j++;
    let end = -1;
    for (let p = j - 1; p >= at + 2; p--) {
      if (s.charCodeAt(p) === 46 && p + 2 < j &&
          LETTER[s.charCodeAt(p + 1)] && LETTER[s.charCodeAt(p + 2)]) {
        end = p + 1;
        while (end < j && LETTER[s.charCodeAt(end)]) end++;
        break;
      }
    }
    if (end < 0) { from = at + 1; continue; }
    if (!parts) parts = [];
    parts.push(s.slice(last, start), '[EMAIL]');
    last = end;
    resume = end;
    from = end;
  }
  if (!parts) return s;
  parts.push(s.slice(last));
  return parts.join('');
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in'));
const text = readFileSync(inDir + '/' + name, 'latin1');
// [-\w] is exactly the brief's key-tail charset [A-Za-z0-9_-].
const masked = maskEmails(
  text.replace(/(?:sk|pk|mfk)_[-\w]{12,}/g, '[KEY]')
).replace(/\b\d{4}(?:[- ]?\d{4}){3}\b/g, '[CARD]');
writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', masked, 'latin1');
