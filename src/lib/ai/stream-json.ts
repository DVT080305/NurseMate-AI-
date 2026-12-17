import { roadmapHeadings } from "@/lib/ai/output";

/**
 * Safely decodes a partial JSON string literal starting at `startQuoteIdx`
 * (pointing at the opening `"`). Stops cleanly before any incomplete escape
 * sequence so raw backslashes or broken `\uXXXX` sequences never flicker.
 */
function readPartialJsonString(
  raw: string,
  startQuoteIdx: number,
): { value: string; closed: boolean; nextIdx: number } {
  let out = "";
  let i = startQuoteIdx + 1;
  const len = raw.length;

  while (i < len) {
    const ch = raw[i];
    if (ch === '"') {
      return { value: out, closed: true, nextIdx: i + 1 };
    }
    if (ch === "\\") {
      if (i + 1 >= len) {
        // Incomplete escape at chunk boundary: wait for next chunk
        return { value: out, closed: false, nextIdx: i };
      }
      const esc = raw[i + 1];
      switch (esc) {
        case '"':
          out += '"';
          i += 2;
          break;
        case "\\":
          out += "\\";
          i += 2;
          break;
        case "/":
          out += "/";
          i += 2;
          break;
        case "b":
          out += "\b";
          i += 2;
          break;
        case "f":
          out += "\f";
          i += 2;
          break;
        case "n":
          out += "\n";
          i += 2;
          break;
        case "r":
          out += "\r";
          i += 2;
          break;
        case "t":
          out += "\t";
          i += 2;
          break;
        case "u": {
          if (i + 6 > len) {
            return { value: out, closed: false, nextIdx: i };
          }
          const hex = raw.slice(i + 2, i + 6);
          if (/^[0-9a-fA-F]{4}$/.test(hex)) {
            out += String.fromCharCode(parseInt(hex, 16));
            i += 6;
          } else {
            return { value: out, closed: false, nextIdx: i };
          }
          break;
        }
        default:
          out += esc;
          i += 2;
          break;
      }
    } else {
      out += ch;
      i += 1;
    }
  }

  return { value: out, closed: false, nextIdx: i };
}

function skipWhitespace(raw: string, idx: number): number {
  let i = idx;
  while (i < raw.length && /\s/.test(raw[i])) i += 1;
  return i;
}

/**
 * Extracts clean user-facing Markdown text progressively from a partially
 * streamed Structured Output JSON object:
 *   { "kind": "answer"|"clarification"|"roadmap", "content": "...", "sections": [...], "videoId": ... }
 *
 * Guarantees that raw JSON keys, braces, quotes, or `videoId` are never exposed.
 */
export function extractStreamingPreview(rawJson: string): string {
  const raw = rawJson.replace(/^\uFEFF/, "");
  let contentText = "";
  const sections: string[] = [];

  let i = skipWhitespace(raw, 0);
  if (raw[i] !== "{") return "";
  i += 1;

  while (i < raw.length) {
    i = skipWhitespace(raw, i);
    if (i >= raw.length || raw[i] === "}") break;
    if (raw[i] === ",") {
      i += 1;
      continue;
    }
    if (raw[i] !== '"') break;

    const keyToken = readPartialJsonString(raw, i);
    if (!keyToken.closed) break;
    const key = keyToken.value;
    i = skipWhitespace(raw, keyToken.nextIdx);
    if (raw[i] !== ":") break;
    i = skipWhitespace(raw, i + 1);
    if (i >= raw.length) break;

    if (raw[i] === '"') {
      const valToken = readPartialJsonString(raw, i);
      if (key === "content") {
        contentText = valToken.value;
      }
      if (!valToken.closed) break;
      i = valToken.nextIdx;
    } else if (raw[i] === "[") {
      i += 1;
      let arrayClosed = false;
      while (i < raw.length) {
        i = skipWhitespace(raw, i);
        if (i >= raw.length) break;
        if (raw[i] === "]") {
          i += 1;
          arrayClosed = true;
          break;
        }
        if (raw[i] === ",") {
          i += 1;
          continue;
        }
        if (raw[i] === '"') {
          const elem = readPartialJsonString(raw, i);
          if (key === "sections" && elem.value.length > 0) {
            sections.push(elem.value);
          }
          if (!elem.closed) break;
          i = elem.nextIdx;
        } else {
          break;
        }
      }
      if (!arrayClosed) break;
    } else {
      // Primitive value (null, boolean, number)
      while (i < raw.length && raw[i] !== "," && raw[i] !== "}") {
        i += 1;
      }
    }
  }

  if (contentText.trim().length > 0) {
    return contentText.trimStart();
  }

  if (sections.length > 0) {
    return sections
      .slice(0, roadmapHeadings.length)
      .map((s, idx) => `## ${idx + 1}. ${roadmapHeadings[idx]}\n\n${s}`)
      .join("\n\n");
  }

  return "";
}

/**
 * Stateful incremental delta emitter: pushes raw JSON chunks and returns only
 * the newly arrived clean text suffix.
 */
export function createStreamDeltaExtractor() {
  let rawBuffer = "";
  let emittedLength = 0;

  return {
    push(rawChunk: string): string {
      rawBuffer += rawChunk;
      const preview = extractStreamingPreview(rawBuffer);
      if (preview.length > emittedLength) {
        const delta = preview.slice(emittedLength);
        emittedLength = preview.length;
        return delta;
      }
      return "";
    },
    getRaw(): string {
      return rawBuffer;
    },
  };
}
