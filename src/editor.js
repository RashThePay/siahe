import { EditorState, StateEffect, StateField } from "@codemirror/state";
import { EditorView, Decoration, keymap } from "@codemirror/view";
import {
  history,
  historyKeymap,
  defaultKeymap,
  invertedEffects,
  isolateHistory,
} from "@codemirror/commands";
import { search, searchKeymap } from "@codemirror/search";
import { markdown } from "@codemirror/lang-markdown";
import { syntaxTree } from "@codemirror/language";
import { align, clip, splice, stamp } from "./trace";
let clipboard;
const states = new WeakMap();
const restore = StateEffect.define(),
  assign = StateEffect.define(),
  show = StateEffect.define();
export function makeEditor(parent, obj, refs, change, select, readOnly) {
  const meta = StateField.define({
    create: () => stamp(obj),
    update(v, t) {
      let x = { ...v },
        offset = 0;
      t.changes.iterChanges((a, b, c, d, ins) => {
        const text = ins.toString(),
          paste = t.isUserEvent("input.paste") || t.isUserEvent("input.drop");
        let mat = paste
          ? clipboard?.text === text
            ? clipboard
            : align(
                text,
                [b > a ? clip(v, a, b) : v, ...refs().filter((y) => y !== obj)],
                "؟",
              )
          : { marks: "م".repeat(text.length), labels: " ".repeat(text.length) };
        splice(x, c, c + b - a, { ...mat, text });
      });
      for (let fx of t.effects) {
        if (fx.is(restore)) x = fx.value;
        if (fx.is(assign)) {
          const { a, b, code } = fx.value;
          if (fx.value.unknown) {
            x.marks =
              x.marks.slice(0, a) +
              x.marks.slice(a, b).replaceAll("؟", code) +
              x.marks.slice(b);
          } else
            x.labels =
              x.labels.slice(0, a) + code.repeat(b - a) + x.labels.slice(b);
        }
      }
      return x;
    },
  });
  const mode = StateField.define({
    create: () => 0,
    update: (s, t) => t.effects.find((e) => e.is(show))?.value ?? s,
  });
  const decor = EditorView.decorations.compute(["doc", meta, mode], (state) => {
    let list = [],
      x = state.field(meta),
      m = state.field(mode);
    syntaxTree(state).iterate({
      enter({ name, from, to }) {
        let cls =
          name === "StrongEmphasis"
            ? "bold"
            : name === "Emphasis"
              ? "italic"
              : name === "Strikethrough"
                ? "strike"
                : name.startsWith("ATXHeading")
                  ? "head"
                  : name.endsWith("Mark")
                    ? "punct"
                    : "";
        if (cls && from < to)
          list.push(Decoration.mark({ class: cls }).range(from, to));
      },
    });
    if (m)
      for (let i = 0, j; i < x.text.length; i = j) {
        const source = (i) =>
          m === 1 && x.labels[i] !== " " ? x.labels[i] : x.marks[i];
        j = i + 1;
        while (j < x.text.length && source(i) === source(j)) j++;
        list.push(
          Decoration.mark({ class: "tag tag" + source(i) }).range(i, j),
        );
      }
    return Decoration.set(list, true);
  });
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: obj.text,
      extensions: [
        EditorState.readOnly.of(readOnly),
        EditorView.editable.of(!readOnly),
        EditorView.lineWrapping,
        markdown(),
        meta,
        mode,
        decor,
        history(),
        search({ top: true }),
        EditorState.phrases.of({
          Find: "جست‌وجو",
          Replace: "جایگزینی",
          "replace all": "جایگزینی همه",
          replace: "جایگزین",
          next: "بعدی",
          previous: "قبلی",
          "match case": "حساس به بزرگی",
          "by word": "کلمهٔ کامل",
          regexp: "عبارت منظم",
          all: "همه",
        }),
        keymap.of([...historyKeymap, ...searchKeymap, ...defaultKeymap]),
        invertedEffects.of((t) =>
          t.docChanged || t.effects.some((e) => e.is(assign) || e.is(restore))
            ? [restore.of(t.startState.field(meta))]
            : [],
        ),
        EditorView.domEventHandlers({
          copy(e, v) {
            let { from, to } = v.state.selection.main;
            clipboard = clip(v.state.field(meta), from, to);
          },
          cut(e, v) {
            let { from, to } = v.state.selection.main;
            clipboard = clip(v.state.field(meta), from, to);
          },
        }),
        EditorView.updateListener.of((u) => {
          for (let t of u.transactions) {
            if (
              readOnly ||
              (!t.docChanged &&
                !t.effects.some((e) => e.is(assign) || e.is(restore)))
            )
              continue;
            const x = t.state.field(meta),
              old = t.startState.field(meta),
              changes = [];
            t.changes.iterChanges((a, b, c, d) =>
              changes.push({
                at: c,
                len: d - c,
                was: clip(old, a, b),
                add: x.text.slice(c, d),
              }),
            );
            if (!changes.length) {
              let a = 0,
                z = old.text.length;
              const same = (i) =>
                old.marks[i] === x.marks[i] && old.labels[i] === x.labels[i];
              while (a < z && same(a)) a++;
              while (z > a && same(z - 1)) z--;
              if (a === z) continue;
              changes.push({
                at: a,
                len: z - a,
                was: clip(old, a, z),
                add: "",
              });
            }
            Object.assign(obj, x);
            change(
              changes,
              t.isUserEvent("recover")
                ? "بازیابی"
                : t.isUserEvent("input.paste")
                  ? "درج"
                  : t.docChanged
                    ? "ویرایش"
                    : "منشأ",
            );
          }
          if (u.selectionSet || u.docChanged) select(u.state.selection.main);
        }),
      ],
    }),
  });
  if (states.has(obj) && states.get(obj).doc.toString() === obj.text)
    view.setState(states.get(obj));
  view.preserve = () => states.set(obj, view.state);
  view.recover = (from, to, part) => {
    if (readOnly) return;
    let x = stamp(obj);
    splice(x, from, to, part);
    view.dispatch({
      changes: { from, to, insert: part.text },
      effects: restore.of(x),
      annotations: isolateHistory.of("full"),
      userEvent: "recover",
      selection: { anchor: from, head: from + part.text.length },
      scrollIntoView: true,
    });
    view.focus();
  };
  view.origin = (code, unknown = false) => {
    let { from: a, to: b } = view.state.selection.main;
    if (b > a && !readOnly)
      view.dispatch({
        effects: assign.of({ a, b, code, unknown }),
        annotations: isolateHistory.of("full"),
      });
  };
  view.mode = (n) => view.dispatch({ effects: show.of(n) });
  view.pick = (a, b) => {
    view.focus();
    view.dispatch({ selection: { anchor: a, head: b }, scrollIntoView: true });
  };
  return view;
}
