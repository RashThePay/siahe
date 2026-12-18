import { diffArrays } from "diff";
export const empty = (name, text = "", marks = "؟".repeat(text.length)) => ({
  name,
  text,
  marks,
  labels: " ".repeat(text.length),
  events: [],
});
export const stamp = (x) => ({
  text: x.text,
  marks: x.marks,
  labels: x.labels,
});
export function align(input, refs, src) {
  let m = src.repeat(input.length).split(""),
    l = " ".repeat(input.length).split(""),
    used = new Set();
  const norm = (s) =>
    s
      .replace(/[يى]/g, "ی")
      .replaceAll("ك", "ک")
      .replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) % 16));
  const normalized = norm(input);
  const words = (s) =>
    Array.from(
      s.matchAll(/[\p{L}\p{N}\u200C]+|\s+|[^\p{L}\p{N}\u200C\s]/gu),
      (v) => ({ str: v[0], at: v.index }),
    );
  const dest = words(normalized);
  for (let r = 0; r < refs.length; r++) {
    const old = refs[r],
      source = norm(old.text),
      from = words(source);
    function take(i, j, len) {
      let a = from[i]?.at,
        b = dest[j]?.at,
        n = (dest[j + len]?.at ?? input.length) - b,
        part = normalized.slice(b, b + n);
      if (!part.trim() || source.slice(a, a + n) !== part) return;
      if (part.trim().length < (r ? 22 : 5) && part !== old.text) return;
      if (
        source.indexOf(part) !== source.lastIndexOf(part) ||
        normalized.indexOf(part) !== normalized.lastIndexOf(part)
      )
        return;
      for (let k = 0; k < n; k++)
        if (!used.has(b + k)) {
          used.add(b + k);
          m[b + k] = old.marks[a + k];
          l[b + k] = old.labels?.[a + k] || " ";
        }
    }
    let i = 0,
      j = 0;
    for (let c of diffArrays(from, dest, {
      comparator: (a, b) => a.str === b.str,
      maxEditLength: 1200,
    }) || []) {
      if (!c.added && !c.removed) take(i, j, c.count);
      if (!c.added) i += c.count;
      if (!c.removed) j += c.count;
    }
    for (let line of normalized.split("\n"))
      if (line.trim().length >= 16 && source.includes(line)) {
        let a = source.indexOf(line),
          b = normalized.indexOf(line);
        if (
          a === source.lastIndexOf(line) &&
          b === normalized.lastIndexOf(line)
        )
          for (let k = 0; k < line.length; k++)
            if (!used.has(b + k)) {
              used.add(b + k);
              m[b + k] = old.marks[a + k];
              l[b + k] = old.labels?.[a + k] || " ";
            }
      }
  }
  // Index only long deleted material, never use it to override current drafts.
  const chunks = new Map();
  for (const v of archived(refs)) {
    let base = 0;
    for (const raw of v.text.split("\n")) {
      let key = norm(raw.trim()),
        at = base + raw.length - raw.trimStart().length;
      base += raw.length + 1;
      if (key.length < 22 || !normalized.includes(key)) continue;
      let pos = normalized.indexOf(key);
      if (pos !== normalized.lastIndexOf(key)) continue;
      const val = {
        marks: v.marks.slice(at, at + key.length),
        labels: v.labels?.slice(at, at + key.length) || " ".repeat(key.length),
      };
      const prev = chunks.get(key);
      if (
        prev === null ||
        (prev && (prev.marks !== val.marks || prev.labels !== val.labels))
      )
        chunks.set(key, null);
      else chunks.set(key, val);
    }
  }
  for (const [key, val] of chunks) {
    const start = normalized.indexOf(key);
    for (let i = 0; i < key.length; i++)
      if (!used.has(start + i)) {
        m[start + i] = val ? val.marks[i] : "؟";
        l[start + i] = val ? val.labels[i] : " ";
        used.add(start + i);
      }
  }
  return { marks: m.join(""), labels: l.join("") };
}
export const clip = (x, a, b) =>
  Object.fromEntries(
    ["text", "marks", "labels"].map((k) => [k, x[k].slice(a, b)]),
  );
export function splice(x, a, b, v) {
  for (let k of ["text", "marks", "labels"])
    x[k] = x[k].slice(0, a) + v[k] + x[k].slice(b);
}
export function back(d, n) {
  const v = stamp(d);
  for (let e of d.events.slice(n).reverse())
    for (let c of e.changes.slice().reverse())
      splice(v, c.at, c.at + c.len, c.was);
  return v;
}

// Reverse each edit in post-change coordinates, keeping selection edges sticky
// only inside the chosen range. Stop when a larger rewrite loses both anchors.
export function* trail(draft, start, end) {
  let doc = stamp(draft),
    a = start,
    b = end;
  for (let i = draft.events.length - 1; i >= 0; i--) {
    const event = draft.events[i],
      initial = doc.text.slice(a, b);
    for (let j = event.changes.length - 1; j >= 0; j--) {
      const c = event.changes[j],
        lo = c.at,
        hi = lo + c.len,
        delta = c.was.text.length - c.len;
      if (event.kind === "منشأ") {
        splice(doc, lo, hi, c.was);
        continue;
      }
      if (hi <= a) {
        a += delta;
        b += delta;
        splice(doc, lo, hi, c.was);
        continue;
      }
      if (lo >= b) {
        splice(doc, lo, hi, c.was);
        continue;
      }
      const previous = doc.text.slice(a, b);
      if (lo < a || hi > b) {
        const same = c.add.indexOf(previous),
          old = c.was.text.indexOf(previous);
        if (
          same < 0 ||
          old < 0 ||
          same !== c.add.lastIndexOf(previous) ||
          old !== c.was.text.lastIndexOf(previous)
        )
          return;
        a = lo + old;
        b = a + previous.length;
      } else b += delta;
      splice(doc, lo, hi, c.was);
      if (a >= b) return;
    }
    if (initial !== doc.text.slice(a, b)) {
      yield {
        t: event.t,
        kind: event.kind,
        part: clip(doc, a, b),
        before: doc.text.slice(Math.max(0, a - 100), a),
        after: doc.text.slice(b, b + 100),
      };
    }
  }
}
export function archived(refs) {
  const out = [];
  for (const ref of refs) {
    for (const event of [...(ref.events || [])].reverse()) {
      if (event.kind === "منشأ") continue;
      for (const c of event.changes)
        if (c.was.text.trim().length >= 22) out.push(c.was);
    }
    for (const v of ref.history || []) if (v.text?.length >= 22) out.push(v);
  }
  return out;
}
