# Learning how ZIP files work

Goal: build a ZIP implementation step by step in `zip file/zip.ts`. Write the ZIP structure and compression logic ourselves, without ZIP or compression libraries. Built-in byte and file APIs are fine.

## 1. Files, bytes, and text

- A file stores a sequence of bytes. Each byte is an integer from 0 to 255.
- Text needs an encoding to turn characters into bytes.
- `new TextEncoder()` takes no arguments. Its `encode(text)` method returns a `Uint8Array` of UTF-8 bytes.
- `text.length` in JavaScript counts UTF-16 code units, so it need not equal the number of characters or UTF-8 bytes. Use `encoded.length` for the byte count.
- In `Aeiou😂😂`, there are 7 visible characters, `text.length` is 9 UTF-16 code units, and UTF-8 uses 13 bytes: 5 for the ASCII vowels and 4 for each emoji.

## 2. ASCII and UTF-8

- ASCII defines values 0 through 127 for English letters, digits, punctuation, and control characters.
- UTF-8 uses the same byte values for ASCII characters and uses multiple bytes for many other characters.
- Example: `A` is byte `65` in both ASCII and UTF-8. `é` is bytes `195, 169` in UTF-8. `😀` is bytes `240, 159, 152, 128` in UTF-8; ASCII cannot represent it.
- Compression processes the resulting bytes, regardless of what those bytes mean as text.

## Completed byte exercise

Encoded `A`, `é`, and emoji as UTF-8 bytes, and verified that `Aeiou😂😂` uses 13 bytes.

## Coming next

## 3. First compression idea: repeated runs

One simple lossless scheme stores a run of repeated bytes as `[count, byte]`. For example, five `A` bytes (`65, 65, 65, 65, 65`) become `[5, 65]`. A decoder repeats the byte `count` times to recover the original data exactly.

This is called run-length encoding (RLE). It is a learning exercise; ZIP's usual DEFLATE compression uses more advanced techniques.

## Current progress

`encodeRuns` now passes the three tests below. The exercise still assumes a nonempty input and runs no longer than 255 bytes.

## Coming next

Write the matching decoder, then compare sizes for repeated and nonrepeated data.

## Testing the encoder

`zip file/zip.test.ts` checks one run (`AAA`), two runs (`AAABB`), and separated runs (`ABA`). From the workspace root, run:

```sh
node --test --test-isolation=none "zip file/zip.test.ts"
```

If the terminal is already inside the `zip file` directory, run:

```sh
node --test --test-isolation=none zip.test.ts
```

The tests compare the encoded output with the expected `[count, byte]` pairs. All three pass.

## Decoder checkpoint

The decoder returns bytes (`Uint8Array`) because ZIP files can contain any kind of file, not just text. `TextDecoder` is only for interpreting decoded bytes as text afterward. The decoded length is the sum of the run counts, which can differ from the encoded array's length. All three decoder tests now pass.

JavaScript `number[]` arrays grow with `.push()`. A `Uint8Array` has a fixed size and no `.push()`. One decoder approach is to build a `number[]` and convert it to `Uint8Array` when returning.

## Next question: when does RLE help?

Each run uses two bytes: one count and one byte value. Compare the original and encoded sizes for `AAAAAA` and `ABCDEF`. Data without consecutive repeats can get larger under RLE.

For `AAAAAA`, six original bytes become `[6, 65]` (two bytes). For `ABCDEF`, six original bytes become six `[1, byte]` pairs (12 bytes). RLE can expand data when there are few consecutive repeats.

`ABCABCABC` has nine original bytes and nine one-byte runs, so this RLE format uses 18 bytes. Repeated sequences are different from repeated adjacent bytes. A back-reference can describe a sequence by saying how far back it starts (distance) and how many bytes to copy (length). This is the core idea behind LZ77, one ingredient of ZIP's usual DEFLATE compression.

For `ABCABC`, a decoder can first write `A`, `B`, `C`. Its output is now `ABC`. To produce the next `ABC`, it can follow an instruction: go back 3 positions in the output and copy 3 bytes. The result is `ABCABC`. This instruction is a back-reference with distance 3 and length 3. Distance and length describe previous output, not positions in the compressed input.

## Current exercise: decode back-references

Represent each token as either a literal byte (a number) or a copy instruction `{ distance, length }`. For example, `[65, 66, 67, { distance: 3, length: 3 }]` decodes to the bytes of `ABCABC`. Build the output in a growing number array and convert it to `Uint8Array` at the end. Process copy instructions one byte at a time; later copied bytes may themselves become source bytes for a longer copy.

Distance and length need not match. After writing `HELLO`, `{ distance: 5, length: 3 }` looks back to the `H` and copies `HEL`, producing `HELLOHEL`.

### Decoder test cases

| Tokens | Expected text | What it checks |
| --- | --- | --- |
| `[65, 66, 67]` | `ABC` | Literals only |
| `[65, 66, 67, { distance: 3, length: 3 }]` | `ABCABC` | One copy |
| `[72, 69, 76, 76, 79, { distance: 5, length: 3 }]` | `HELLOHEL` | Distance differs from length |
| `[65, 66, 67, { distance: 3, length: 3 }, { distance: 3, length: 3 }]` | `ABCABCABC` | Two copies |
| `[65, { distance: 1, length: 5 }]` | `AAAAAA` | Overlapping copy: newly written bytes can be copied |

The back-reference decoder passes all five of these cases, including the overlapping copy. All 11 current tests pass. The exercise assumes valid copy instructions (a positive distance that points into existing output).
