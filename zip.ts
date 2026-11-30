let text: string = "AAB";
let encoder: TextEncoder = new TextEncoder();
const encoded: Uint8Array = encoder.encode(text);
console.log(encoded);
type Token = number | { distance: number; length: number };

export function encodeRuns(input: Uint8Array): number[] {
  let len: number = 0;
  let count: number = 1;
  let output: number[] = [];
  for (let i = 1; i < input.length; i++) {
    if (input[i] == input[i - 1]) {
      count++;
    } else {
      output[len++] = count;
      output[len++] = input[i - 1];
      count = 1;
    }
  }
  output[len++] = count;
  output[len++] = input[input.length - 1];
  return output;
}

export function decodeRuns(input: number[]): Uint8Array {
  let len: number = 0;
  let output: number[] = [];
  for (let i = 0; i < input.length; i += 2) {
    let count = input[i];
    let value = input[i + 1];
    for (let j = 0; j < count; j++) {
      output.push(value);
    }
  }

  return new Uint8Array(output);
}

export function decodeBackrefs(tokens: Token[]): Uint8Array {
  let output: number[] = [];

  for (let token of tokens) {
    if (typeof token === "number") {
      output.push(token);
    } else {
      let { distance, length } = token;
      let start = output.length - distance;
      for (let i = 0; i < length; i++) {
        output.push(output[start + i]);
      }
    }
  }

  return new Uint8Array(output);
}
