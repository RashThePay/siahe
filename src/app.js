import { seed, cats, upgrade, compose, templateText } from "./seeds";
import { start, locked, save, refresh, local, logout, discard } from "./store";
import { trail, empty, align, back, stamp, clip } from "./trace";
import { makeEditor } from "./editor";
import { diffWords } from "diff";
import {
  createElement,
  NotebookPen,
  PenLine,
  Files,
  History,
  Search,
  Settings,
  Plus,
  ChevronDown,
  PanelLeft,
  PanelRight,
  Maximize,
  Layers,
  Lightbulb,
  Bookmark,
  Copy,
  Highlighter,
  FileText,
  Sparkles,
  Feather,
  Blend,
  SquarePen,
  BookOpen,
  Ellipsis,
  Check,
  HelpCircle,
  ArrowUpRight,
  Trash,
  Folder,
  Braces,
  MessageSquare,
  Tags,
  GitBranch,
  Download,
  Sun,
  Replace,
  Compass,
} from "lucide";
const $ = (id) => document.getElementById(id),
  esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;"),
  fa = (n) => n.toLocaleString("fa"),
  at = (t) => new Date(t).toLocaleString("fa-IR"),
  uid = () => crypto.randomUUID();
const icons = {
  NotebookPen,
  PenLine,
  Files,
  History,
  Search,
  Settings,
  Plus,
  ChevronDown,
  PanelLeft,
  PanelRight,
  Maximize,
  Layers,
  Lightbulb,
  Bookmark,
  Copy,
  Highlighter,
  FileText,
  Sparkles,
  Feather,
  Blend,
  SquarePen,
  BookOpen,
  Ellipsis,
  Check,
  HelpCircle,
  ArrowUpRight,
  Trash,
  Folder,
  Braces,
  MessageSquare,
  Tags,
  GitBranch,
  Download,
  Sun,
  Replace,
  Compass,
};
const icon = (n) => (n ? createElement(icons[n]).outerHTML : "");
let actions = new Map(),
  num = 0;
function on(fn) {
  let i = ++num;
  actions.set(i, fn);
  return i;
}
function b(t, i, f, cls = "") {
  return (
    '<button class="' +
    cls +
    '" title="' +
    esc(t) +
    '" data-b="' +
    on(f) +
    '">' +
    icon(i) +
    (cls.includes("mini") ? "" : esc(t)) +
    "</button>"
  );
}
const ib = (i, t, f) => b(t, i, f, "mini"),
  row = (...a) => "<div class=row>" + a.join("") + "</div>",
  title = (x) => "<h2>" + esc(x) + "</h2>",
  input = (id, v = "", pl = "") =>
    '<input id="' +
    id +
    '" value="' +
    esc(v) +
    '" placeholder="' +
    esc(pl) +
    '">',
  ta = (id, v = "", r = 4) =>
    '<textarea rows="' + r + '" id="' + id + '">' + esc(v) + "</textarea>",
  options = (a, v) =>
    a
      .map(
        (x) =>
          "<option " + (x === v ? "selected" : "") + ">" + esc(x) + "</option>",
      )
      .join("");
document.addEventListener("click", (ev) => {
  let el = ev.target.closest("[data-b]");
  if (el) actions.get(+el.dataset.b)?.();
});
const close = () => $("box").close();
function modal(t, s) {
  $("box").innerHTML = row(title(t), b("بستن", "", close, "push")) + s;
  if (!$("box").open) $("box").showModal();
}
function question(message, value) {
  const dialog = document.createElement("dialog");
  document.body.append(dialog);
  dialog.innerHTML =
    "<form method=dialog>" +
    title(message) +
    (value === null ? "" : input("response", value)) +
    "<br><button class=primary value=yes>تأیید</button><button value=no>انصراف</button></form>";
  return new Promise((resolve) => {
    dialog.onclose = () => {
      resolve(
        dialog.returnValue === "yes"
          ? value === null
            ? true
            : dialog.querySelector("input").value
          : null,
      );
      dialog.remove();
    };
    dialog.showModal();
    dialog.querySelector("input")?.select();
  });
}
const ask = (t, v = "") => question(t, v),
  approve = (t) => question(t, null);
function toast(t) {
  $("toast").innerText = t;
  setTimeout(() => {
    if ($("toast").innerText === t) $("toast").innerText = "";
  }, 3100);
}
const words = (x) => fa((x.match(/\S+/g) || []).length);
async function copy(s) {
  try {
    await navigator.clipboard.writeText(s);
    toast("کپی شد");
  } catch {
    modal("کپی دستی", ta("raw", s));
    $("raw").select();
  }
}
function download(x, n) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([x], { type: "text/plain;charset=utf-8" }),
  );
  a.download = n;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const newProject = (name) => ({
  name,
  drafts: [empty("پیش‌نویس اول")],
  di: 0,
  ideas: [],
});
let data,
  p,
  d,
  view,
  side,
  pi = 0,
  page = 0,
  left = false,
  hide = false,
  mode = 0,
  current = 0,
  idx = 0,
  filter = "",
  cat = "",
  topic = "",
  stash = new Set(),
  session,
  searchScope = "همه",
  sideMode = 0;
const origins = ["م", "ه", "ت", "پ", "؟"],
  codes = ["م", "ه", "و", "ی", "ت", "ب", "؟", "پ"],
  states = ["باز", "قطعی", "ترجیحی", "آزمایشی", "ذخیره", "ردشده", "بررسی‌نشده"],
  labels = [
    "نوشتهٔ من",
    "نوشتهٔ هوش",
    "هوش با ویرایش من",
    "من با ویرایش هوش",
    "تعاملی",
    "بازنویسی مستقل",
    "نامشخص",
    "پژوهش",
  ],
  glyphs = [
    "PenLine",
    "Sparkles",
    "SquarePen",
    "Highlighter",
    "Blend",
    "Feather",
    "HelpCircle",
    "BookOpen",
  ];
function oldEntry(v) {
  return {
    id: uid(),
    title: v[0],
    cats: v[9] && v[9] !== "سایر" ? [v[9]] : [],
    topics: v[7] ? [v[7]] : [],
    lines: [{ text: v[1], origin: v[2], state: v[3], notes: v.slice(4, 9) }],
  };
}
function convert(x) {
  if (!x.projects?.length || !x.prompts?.length) throw Error("پشتیبان نامعتبر");
  upgrade(x);
  for (let z of x.projects) {
    z.id ??= uid();
    z.entries ??= z.ideas.map(oldEntry);
    delete z.ideas;
    z.pads ??= [empty("چرک‌نویس")];
    z.pad ??= 0;
    z.snaps ??= [];
    z.sessions ??= [];
    for (let a of [...z.drafts, ...z.pads]) {
      a.id ??= uid();
      a.events ??= [];
      a.labels ??= " ".repeat(a.text.length);
      if (a.marks.length !== a.text.length) throw Error("برچسب نامعتبر");
    }
  }
  return x;
}
function snapshot() {
  let json = JSON.stringify(p.entries),
    last = p.snaps.at(-1);
  if (!last || JSON.stringify(last.items) !== json) {
    last = { id: uid(), items: structuredClone(p.entries), time: Date.now() };
    p.snaps.push(last);
  }
  return last.id;
}
function touch(idea = false) {
  let t = Date.now(),
    s = p.sessions.at(-1);
  if (!s || t - s.time > 1800000) {
    seal();
    s = { id: uid(), start: t, time: t, ideas: snapshot(), drafts: [] };
    p.sessions.push(s);
  }
  s.time = t;
  if (idea) s.ideas = snapshotDeferred();
  if (!s.drafts.includes(d.id)) s.drafts.push(d.id);
  return s.id;
}
function snapshotDeferred() {
  let s = p.sessions.at(-1);
  if (!s.live) {
    s.live = uid();
    p.snaps.push({ id: s.live, time: Date.now(), items: p.entries });
  }
  let sn = p.snaps.find((x) => x.id === s.live);
  sn.items = p.entries;
  sn.time = Date.now();
  return s.live;
}
function seal() {
  let s = p?.sessions.at(-1);
  if (s?.live) {
    let sn = p.snaps.find((x) => x.id === s.live);
    sn.items = structuredClone(sn.items);
    delete s.live;
  }
}
function commit() {
  save();
  close();
  render();
}
function go(n) {
  if (n === 1) overview = true;
  page = n;
  close();
  render();
}
function changeProject(i) {
  seal();
  pi = i;
  current = 0;
  cat = topic = filter = "";
  stash.clear();
  ori = statusFilter = "";
  overview = true;
  go(0);
}
async function createProject() {
  let n = await ask("نام داستان");
  if (n) {
    data.projects.push(newProject(n));
    convert(data);
    changeProject(data.projects.length - 1);
    save();
  }
}
function projects() {
  modal(
    "داستان‌ها",
    data.projects
      .map((x, i) => b(x.name, "Folder", () => changeProject(i), "item"))
      .join("") + b("پروژهٔ تازه", "Plus", createProject, "primary"),
  );
}
const screens = ["دست‌نوشته", "ایده‌ها", "جعبه‌ابزار", "نسخه‌ها"],
  symbols = ["NotebookPen", "Lightbulb", "Braces", "History"];
function render() {
  close();
  $("floatbar")?.remove();
  if (view) {
    let a = view.state.selection.main;
    d.a = a.from;
    d.b = a.to;
    d.scroll = view.scrollDOM.scrollTop;
    view.scrollDOM.onscroll = null;
    view.preserve();
  }
  actions.clear();
  view?.destroy();
  side?.preserve();
  side?.destroy();
  view = side = null;
  p = data.projects[pi];
  d = p.drafts[p.di];
  $("root").innerHTML =
    "<header><strong>سیاهه</strong>" +
    b(p.name, "ChevronDown", projects, "project") +
    "<span class=sep>/</span>" +
    b(d.name, "GitBranch", () => go(3)) +
    "<span id=status class=push></span>" +
    (locked
      ? b("بازخوانی", "", () => location.reload())
      : ib("Maximize", "تمرکز", () =>
          document.body.classList.toggle("focus"),
        )) +
    "</header><div class=workspace><nav>" +
    screens
      .map((s, i) =>
        b(s, symbols[i], () => go(i), "mini " + (i === page ? "active" : "")),
      )
      .join("") +
    ib("Search", "جست‌وجوی سراسری", () => searchAll()) +
    "<i></i>" +
    ib("Settings", "تنظیمات", settings) +
    "</nav><main id=main></main></div>";
  refresh();
  [write, ideas, prompts, versions][page]();
  if (locked) {
    document.querySelectorAll("input,textarea,select,button").forEach((x) => {
      if (x.title !== "بازخوانی") x.disabled = true;
    });
    toast(
      "تب دوم فقط برای مطالعه است. برای ویرایش، تب اول را ببند و اینجا بازخوانی کن.",
    );
  }
}
function jump(i) {
  p.di = i;
  go(0);
  save();
}
async function branch(v = d) {
  let n = await ask("نام درفت تازه", "درفت " + fa(p.drafts.length + 1));
  if (!n) return;
  seal();
  d.snap = snapshot();
  p.drafts.push({
    ...empty(n),
    ...stamp(v),
    id: uid(),
    parent: d.name,
    snap: d.snap,
  });
  jump(p.drafts.length - 1);
}
function importD() {
  modal(
    "ورود درفت و تطبیق با «" + d.name + "»",
    ta("incoming", "", 10) +
      "منشأ قسمت‌های تازه <select id=neworigin>" +
      options(["هوش", "من", "نامشخص"]) +
      "</select>" +
      b(
        "ساخت درفت",
        "GitBranch",
        () => {
          let text = $("incoming").value;
          if (text)
            branch({
              text,
              ...align(
                text,
                [d, ...p.drafts.filter((x) => x !== d).reverse()],
                ["ه", "م", "؟"][$("neworigin").selectedIndex],
              ),
            });
        },
        "primary",
      ),
  );
}
function headings() {
  return Array.from(d.text.matchAll(/^#{1,4} +(.+)$/gm), (m) => [
    m[1],
    m.index,
  ]);
}
function outline() {
  $("outline").innerHTML =
    row(
      "<small>بخش‌های داستان</small>",
      ib("Plus", "عنوان در محل مکان‌نما", async () => {
        let a = view.state.doc.lineAt(view.state.selection.main.head).from,
          n = await ask("عنوان بخش");
        if (n)
          view.dispatch({ changes: { from: a, insert: "## " + n + "\n\n" } });
      }),
    ) +
    b("آغاز متن", "FileText", () => view.pick(0, 0), "item") +
    headings()
      .map(([n, a]) => b(n, "", () => view.pick(a, a), "item"))
      .join("") +
    "<hr>" +
    row(
      "<small>درفت‌ها</small>",
      ib("GitBranch", "شاخهٔ تازه", () => branch()),
    ) +
    p.drafts
      .map((v, i) =>
        b(v.name, "", () => jump(i), "item " + (v === d ? "active" : "")),
      )
      .join("") +
    b("ورود درفت", "Plus", importD, "item muted");
}
const refs = () => [d, ...p.drafts.slice().reverse(), ...p.pads];
function record(changes, kind) {
  let t = Date.now(),
    s = p.sessions.at(-1);
  if (s && t - s.time > 1800000) seal();
  let sid = touch(),
    ev = d.events.at(-1);
  if (
    ev &&
    kind === "ویرایش" &&
    kind === ev.kind &&
    t - ev.t < 45000 &&
    changes.length === 1 &&
    ev.sid === sid &&
    !changes[0].add.includes("\n") &&
    !ev.changes.at(-1).add.endsWith("\n") &&
    changes[0].was.text.length <= 2 &&
    ev.changes.at(-1).was.text.length <= 2 &&
    Math.abs(ev.changes.at(-1).at + ev.changes.at(-1).len - changes[0].at) <=
      2 &&
    !changes.some((x) => x.was.text.length > 10)
  ) {
    ev.changes.push(...changes);
    ev.t = t;
  } else d.events.push({ changes, kind, t, sid });
  if (kind === "درج") {
    const c = changes.at(-1),
      start = c.at,
      end = start + c.len;
    if (d.marks.slice(start, end).includes("؟")) {
      const ref = d.text;
      $("toast").innerHTML =
        "قسمت‌های تازه " +
        ["م", "ه", "ت", "و", "ی"]
          .map((k) =>
            b(
              labels[codes.indexOf(k)],
              glyphs[codes.indexOf(k)],
              () => {
                if (ref !== d.text || !view) return;
                view.pick(start, end);
                view.origin(k, true);
                $("toast").innerHTML = "";
                view.pick(end, end);
              },
              "mini tag" + k,
            ),
          )
          .join("");
      setTimeout(() => {
        if ($("toast").textContent.startsWith("قسمت‌های"))
          $("toast").innerHTML = "";
      }, 9000);
    }
  }
  d.time = t;
  d.snap = p.sessions.at(-1).ideas;
  count();
  save();
  let key = JSON.stringify(headings());
  if (oldOutline !== key) {
    oldOutline = key;
    outline();
  }
}
let oldOutline = "";
function selected() {
  return [d.a || 0, d.b || 0];
}
function count() {
  let [a, b] = selected();
  $("count").textContent =
    words(d.text) +
    " واژه" +
    (a !== b ? "  ·  " + words(d.text.slice(a, b)) + " انتخاب" : "");
}
function takeLine(v) {
  let { from, to } = v.state.doc.lineAt(v.state.selection.main.head);
  v.pick(from, to);
}
function takeSentence() {
  let [a, z] = selected(),
    s = d.text;
  if (a === z && a > 0 && /[.!؟\n]/.test(s[a - 1])) {
    a--;
    z--;
  }
  while (a && !/[.!؟\n]/.test(s[a - 1])) a--;
  while (z < s.length && !/[.!؟\n]/.test(s[z])) z++;
  if (z < s.length) z++;
  view.pick(a, z);
}
function pickOrigin() {
  if (d.a === d.b || d.a == null) takeSentence();
  modal(
    "منشأ قطعه",
    codes
      .slice(0, 7)
      .map((x, i) =>
        b(
          labels[i],
          glyphs[i],
          () => {
            close();
            view.origin(x);
            view.mode(1);
            view.focus();
          },
          "item tag" + x,
        ),
      )
      .join("") +
      b("برداشتن برچسب دستی", "", () => {
        close();
        view.origin(" ");
      }),
  );
}
function viewMode() {
  modal(
    "نمایش منشأ",
    ["متن عادی", "با برچسب‌های دستی", "ثبت اولیه"]
      .map((t, i) =>
        b(
          t,
          "Layers",
          () => {
            mode = i;
            close();
            view.mode(i);
          },
          "item",
        ),
      )
      .join("") +
      codes
        .slice(0, 7)
        .map(
          (x, i) => '<span class="tag tag' + x + '">' + labels[i] + "</span> ",
        )
        .join(""),
  );
}
function localHistory() {
  if (!view || locked) return;
  let { from: a, to: z } = view.state.selection.main;
  if (a === z) {
    takeSentence();
    ({ from: a, to: z } = view.state.selection.main);
  }
  if (a === z) return toast("ابتدا جمله‌ای را انتخاب کن");
  const stream = trail(d, a, z),
    initial = d.text;
  modal(
    "گذشتهٔ قطعه",
    "<small>نسخهٔ جاری • " +
      esc(d.name) +
      "</small><pre class=current>" +
      esc(d.text.slice(a, z)) +
      "</pre><section id=edits></section>" +
      b("نمایش بیشتر", "", more, "more"),
  );
  function more() {
    for (let n = 0; n < 12; n++) {
      const { done, value: v } = stream.next();
      if (done) {
        document.querySelector(".more").remove();
        $("edits").insertAdjacentHTML(
          "beforeend",
          "<small>تغییر قدیمی‌تری با محدودهٔ مطمئن پیدا نشد.</small>",
        );
        return;
      }
      $("edits").insertAdjacentHTML(
        "beforeend",
        "<div class=revision><small>پیش از " +
          esc(v.kind) +
          " · " +
          at(v.t) +
          "</small><pre>" +
          esc(v.part.text) +
          "</pre><details><summary>در بافت قبلی</summary><pre>" +
          esc(v.before) +
          "<mark>" +
          esc(v.part.text) +
          "</mark>" +
          esc(v.after) +
          "</pre></details>" +
          row(
            b(
              "بازیابی همین قطعه",
              "History",
              () => {
                if (d.text !== initial) return;
                close();
                view.recover(a, z, v.part);
                toast("قطعه برگشت. با Ctrl+Z می‌توانی آن را برگردانی.");
              },
              "primary",
            ),
            b("کپی", "Copy", () => copy(v.part.text)),
          ) +
          "</div>",
      );
    }
  }
  more();
}
function deletions() {
  modal(
    "حذفیات این درفت",
    input("dq", "", "جست‌وجو در متن حذف‌شده") +
      "<label><input id=smallD type=checkbox> نمایش حذف‌های کوتاه و اصلاحات تایپی</label><section id=deleted></section>",
  );
  let all = [];
  for (const e of [...d.events].reverse())
    if (e.kind !== "منشأ")
      for (const c of [...e.changes].reverse())
        if (c.was.text.trim() && c.was.text !== c.add)
          all.push({ t: e.t, v: c.was });
  function show() {
    const q = $("dq").value,
      items = all.filter(
        (x) =>
          x.v.text.includes(q) &&
          (q || $("smallD").checked || x.v.text.trim().length >= 5),
      );
    let n = 0;
    $("deleted").innerHTML =
      "<small>" +
      fa(items.length) +
      " قطعه</small><section id=removed></section>" +
      b("بیشتر", "", next, "more");
    function next() {
      for (const { t, v } of items.slice(n, n + 20))
        $("removed").insertAdjacentHTML(
          "beforeend",
          "<div class=revision><small>" +
            at(t) +
            "</small><pre>" +
            esc(v.text) +
            "</pre>" +
            row(
              b("کپی", "Copy", () => copy(v.text)),
              b("درج در محل نشانگر", "PenLine", () => {
                let pos = Math.min(d.b || 0, d.text.length);
                go(0);
                view.recover(pos, pos, v);
              }),
            ) +
            "</div>",
        );
      n += 20;
      if (n >= items.length) document.querySelector(".more")?.remove();
    }
    next();
  }
  $("smallD").onchange = show;
  $("dq").oninput = show;
  show();
}
function readMode() {
  modal(
    "مطالعه",
    '<pre class="reading">' +
      esc(
        d.text.replace(/^#{1,6} +/gm, "").replace(/(\*\*|~~|\*)(.+?)\1/g, "$2"),
      ) +
      "</pre>",
  );
}
function toolsMenu() {
  modal(
    "ابزارهای نوشتن",
    [
      ["PenLine", "انتخاب جمله", takeSentence],
      ["FileText", "انتخاب پاراگراف", () => takeLine(view)],
      ["Highlighter", "برچسب انتخاب", pickOrigin],
      ["MessageSquare", "یادداشت روی انتخاب", comment],
      ["Bookmark", "نشان‌گذاری", bookmark],
      ["Download", "خروجی", exportD],
    ]
      .map(([i, n, f]) =>
        b(
          n,
          i,
          () => {
            close();
            f();
          },
          "item",
        ),
      )
      .join(""),
  );
}
function floatbar() {
  let bar = $("floatbar");
  if (
    !view ||
    page ||
    locked ||
    $("box").open ||
    view.state.selection.main.empty
  ) {
    bar?.remove();
    return;
  }
  let { from, to, head } = view.state.selection.main,
    rect = view.coordsAtPos(head),
    bounds = view.dom.getBoundingClientRect();
  if (!rect || rect.top < bounds.top || rect.top > bounds.bottom) {
    bar?.remove();
    return;
  }
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "floatbar";
    document.body.append(bar);
    const text = () => d.text.slice(...selected());
    bar.innerHTML =
      ib("Copy", "کپی", () => {
        view.focus();
        if (!document.execCommand("copy")) copy(text());
      }) +
      ib("Highlighter", "تعیین منشأ", pickOrigin) +
      ib("MessageSquare", "یادداشت", comment) +
      ib("Lightbulb", "ثبت در ورودی‌ها", () => {
        let x = entry();
        x.lines[0].text = text();
        x.lines[0].origin = "؟";
        p.entries.unshift(x);
        changed();
        toast("در ورودی‌ها ثبت شد");
      }) +
      ib("Braces", "پرامپت برای این قطعه", () => {
        idx = Math.max(
          0,
          data.prompts.findIndex((t) => t.text.includes("{{selection}}")),
        );
        go(2);
      }) +
      ib("History", "گذشتهٔ انتخاب", localHistory) +
      ib("Ellipsis", "بیشتر", toolsMenu);
    bar.onmousedown = (e) => e.preventDefault();
  }
  bar.style.left =
    Math.max(
      5,
      Math.min(
        innerWidth - bar.offsetWidth - 5,
        rect.left - bar.offsetWidth / 2,
      ),
    ) + "px";
  bar.style.top =
    (rect.top > bounds.top + 52 ? rect.top - 49 : rect.bottom + 5) + "px";
}
function write() {
  $("main").innerHTML =
    "<aside id=outline " +
    (hide ? "hidden" : "") +
    "></aside><section id=sheet><div class=tools>" +
    ib("PanelRight", "بخش‌ها", () => {
      if (innerWidth <= 850) {
        $("outline").hidden = false;
        $("outline").classList.toggle("mobile");
      } else {
        hide = !hide;
        $("outline").hidden = hide;
      }
    }) +
    ib("Layers", "نمایش منشأ", viewMode) +
    ib("Search", "جست‌وجو در درفت", () => find(view)) +
    ib("Ellipsis", "ابزارهای نوشتن", toolsMenu) +
    "<span class=push></span>" +
    b("کنار دست", "PanelLeft", () => {
      left = !left;
      pad();
    }) +
    "</div><div id=paper></div><footer><span id=count></span>" +
    b("گذشتهٔ قطعه", "History", localHistory) +
    "<span class=push></span>" +
    ib("BookOpen", "مطالعه", readMode) +
    ib("Braces", "کار با متن انتخابی", () => go(2)) +
    "</footer></section><aside id=pad></aside>";
  view = makeEditor(
    $("paper"),
    d,
    refs,
    record,
    (r) => {
      d.a = r.from;
      d.b = r.to;
      requestAnimationFrame(floatbar);
      count();
    },
    locked,
  );
  if (d.b <= d.text.length)
    view.dispatch({ selection: { anchor: d.a, head: d.b } });
  view.mode(mode);
  const keep = view,
    pos = d.scroll || 0;
  requestAnimationFrame(() => {
    if (keep === view) {
      keep.scrollDOM.scrollTop = pos;
      keep.requestMeasure();
    }
  });
  view.scrollDOM.onscroll = () => (d.scroll = view.scrollDOM.scrollTop);
  view.scrollDOM.addEventListener("scroll", floatbar);
  count();
  outline();
  pad();
}
async function comment() {
  let [a, b1] = selected();
  let x = await ask("یادداشت برای این قطعه");
  if (x) {
    (d.notes ??= []).push({ text: d.text.slice(a, b1), note: x });
    left = true;
    sideMode = 1;
    save();
    pad();
  }
}
function pad() {
  side?.preserve();
  side?.destroy();
  side = null;
  let el = $("pad");
  el.hidden = !left;
  if (!left) return;
  let v = p.pads[p.pad];
  el.innerHTML = row(
    b(
      "برگه‌ها",
      "",
      () => {
        sideMode = 0;
        pad();
      },
      !sideMode ? "active" : "",
    ),
    b(
      "یادداشت‌ها",
      "",
      () => {
        sideMode = 1;
        pad();
      },
      sideMode ? "active" : "",
    ),
    ib("PanelLeft", "بستن", () => {
      left = false;
      pad();
    }),
  );
  if (sideMode) {
    el.innerHTML +=
      (d.notes || [])
        .map(
          (x) => "<blockquote>" + esc(x.text) + "</blockquote>" + esc(x.note),
        )
        .join("<hr>") || "هنوز یادداشتی نیست";
    return;
  }
  el.innerHTML +=
    row(
      "<select id=padselect>" +
        options(
          p.pads.map((x) => x.name),
          v.name,
        ) +
        "</select>",
      ib("PenLine", "تغییر نام برگه", async () => {
        let name = await ask("نام برگه", v.name);
        if (name) {
          v.name = name;
          save();
          pad();
        }
      }),
      ib("Plus", "برگهٔ تازه", async () => {
        let n = await ask("نام برگه", "پارتیتور");
        if (n) {
          p.pad = p.pads.push({ ...empty(n), id: uid() }) - 1;
          pad();
          save();
        }
      }),
    ) +
    "<div id=scratch></div>" +
    row(
      b("انتخاب بند", "FileText", () => takeLine(side)),
      b("کپی", "Copy", () => {
        let { from, to } = side.state.selection.main;
        copy(v.text.slice(from, to) || v.text);
        side.focus();
        document.execCommand("copy");
      }),
    );
  $("padselect").onchange = (e) => {
    p.pad = e.target.selectedIndex;
    pad();
    save();
  };
  side = makeEditor(
    $("scratch"),
    v,
    refs,
    () => {
      touch();
      save();
    },
    () => {},
    locked,
  );
}
async function bookmark() {
  seal();
  d.events.push({
    t: Date.now(),
    kind: "نشان",
    changes: [],
    sid: touch(),
    name: (await ask("نام اختیاری نشان")) || "",
    snap: snapshot(),
  });
  save();
  toast("نشان ثبت شد");
}
function exportD() {
  let txt = "";
  for (let i = 0, prev; i < d.text.length; i++) {
    let c = d.labels[i] === " " ? d.marks[i] : d.labels[i];
    if (c !== prev)
      txt += "[" + (c === "و" ? "وم" : c === "ی" ? "وه" : c) + "] ";
    prev = c;
    txt += d.text[i];
  }
  modal(
    "خروجی",
    b("مارک‌داون", "Download", () => download(d.text, d.name + ".md")) +
      b("با منشأ", "Download", () => download(txt, d.name + "-tags.md")) +
      b("پشتیبان کامل", "Download", backup),
  );
}
function version(x) {
  let html = diffWords(x.text, d.text, { maxEditLength: 2000 })
    ?.map((v) => {
      let k = v.added ? "ins" : v.removed ? "del" : "span";
      return "<" + k + ">" + esc(v.value) + "</" + k + ">";
    })
    .join("");
  modal(
    "مقایسه با درفت جاری",
    row(
      b("بازیابی در شاخهٔ تازه", "GitBranch", () => branch(x)),
      b("کپی نسخهٔ گذشته", "Copy", () => copy(x.text)),
    ) +
      "<pre>" +
      (html || esc(x.text)) +
      "</pre>",
  );
}
function seeSnap(id) {
  let snap = p.snaps.find((x) => x.id === id);
  modal(
    "ایده‌های ثبت‌شده در آن مقطع",
    "<pre>" + esc(snap ? md(snap.items) : "وضعیت ثبت‌شده‌ای نیست") + "</pre>",
  );
}
function versions() {
  let list = "",
    last;
  d.events.forEach((v, i) => {
    let removed =
        v.kind === "منشأ" ? "" : v.changes.map((x) => x.was.text).join(" "),
      sample =
        v.name ||
        v.changes
          .map((x) => x.add || x.was.text)
          .join("")
          .slice(0, 55);
    if (last !== v.sid) list = "<hr>" + list;
    last = v.sid;
    list =
      row(
        "<small>" + esc(at(v.t)) + "</small>",
        b(v.kind + " " + sample, "", () => version(back(d, i)), "short"),
        v.snap
          ? ib("Lightbulb", "ایده‌های این نشان", () => seeSnap(v.snap))
          : "",
        removed.trim().length >= 5
          ? ib("Trash", "قطعات حذف‌شده", () =>
              modal(
                "حذفیات",
                "<pre>" +
                  esc(removed) +
                  "</pre>" +
                  b("کپی", "Copy", () => copy(removed)),
              ),
            )
          : "",
      ) + list;
  });
  $("main").innerHTML =
    "<aside>" +
    p.drafts
      .map((x, i) =>
        b(
          x.name,
          "GitBranch",
          () => {
            p.di = i;
            commit();
          },
          "item " + (x === d ? "active" : ""),
        ),
      )
      .join("") +
    b("ورود درفت", "Plus", importD) +
    "</aside><section class=content>" +
    title(d.name) +
    row(
      b("نگارش", "PenLine", () => go(0)),
      b("تغییر نام", "", async () => {
        d.name = (await ask("نام", d.name)) || d.name;
        commit();
      }),
      b("شاخه", "GitBranch", () => branch()),
      d.snap ? b("سیاههٔ این درفت", "Lightbulb", () => seeSnap(d.snap)) : "",
      b("حذفیات این درفت", "Trash", deletions),
    ) +
    "<h3>مقایسهٔ درفت‌ها</h3>" +
    p.drafts
      .filter((x) => x !== d)
      .map((x) => b(x.name, "Files", () => version(x)))
      .join("") +
    "<h3>سیاهه در پایان جلسه‌ها</h3>" +
    p.sessions
      .filter((s) => s.drafts.includes(d.id))
      .reverse()
      .map((s) => b(at(s.time), "Lightbulb", () => seeSnap(s.ideas)))
      .join("") +
    "<h3>پیش از هر تغییر</h3>" +
    list +
    (d.history || [])
      .map((x) =>
        b(x.date, "History", () =>
          version({ ...empty("", x.text, x.marks), ...x }),
        ),
      )
      .join("") +
    "</section>";
}
const line = () => ({ text: "", origin: "م", state: "باز" }),
  entry = () => ({
    id: uid(),
    title: "",
    cats: [],
    topics: [],
    lines: [line()],
  });
const nameOf = (x) => x.title || x.lines[0]?.text.slice(0, 46) || "مدخل تازه";
const md = (items) =>
  items
    .map(
      (x) =>
        "### " +
        nameOf(x) +
        "\n" +
        [...x.cats, ...x.topics].join("، ") +
        "\n" +
        x.lines
          .map((y) => "- [" + y.origin + "] " + y.state + " — " + y.text)
          .join("\n"),
    )
    .join("\n\n");
let overview = true,
  ori = "",
  statusFilter = "",
  offset = 0;
function okLine(l) {
  return (
    (!ori || l.origin === ori) && (!statusFilter || l.state === statusFilter)
  );
}
function active() {
  return p.entries.filter(
    (x) =>
      x.lines.some(okLine) &&
      (cat === "ورودی‌ها"
        ? !x.cats.length && !x.topics.length
        : !cat || x.cats.includes(cat)) &&
      (!topic || x.topics.includes(topic)) &&
      (!filter ||
        [x.title, ...x.lines.map((y) => y.text)].join(" ").includes(filter)),
  );
}
function changed() {
  if (Date.now() - p.sessions.at(-1)?.time > 1800000) seal();
  touch(true);
  save();
}
function addEntry() {
  overview = false;
  let x = entry();
  if (cat && cat !== "ورودی‌ها") x.cats = [cat];
  if (topic) x.topics = [topic];
  filter = "";
  current = 0;
  p.entries.unshift(x);
  changed();
  render();
  $("l0").focus();
}
function ideas() {
  let all = [...new Set([...cats, ...p.entries.flatMap((x) => x.cats)])],
    topics = [...new Set(p.entries.flatMap((x) => x.topics))];
  $("main").innerHTML =
    "<aside>" +
    row(title("ایده‌ها"), ib("Plus", "مدخل تازه", addEntry)) +
    input("filter", filter, "جست‌وجو در مدخل‌ها") +
    "<select id=cats>" +
    options(["همهٔ دسته‌ها", "ورودی‌ها", ...all], cat) +
    "</select><select id=topics>" +
    options(["همهٔ موضوعات", ...topics], topic) +
    "</select><select id=ori>" +
    options(
      ["همهٔ منشأها", ...origins.map((o) => labels[codes.indexOf(o)])],
      labels[codes.indexOf(ori)],
    ) +
    "</select><select id=stat>" +
    options(["همهٔ وضعیت‌ها", ...states], statusFilter) +
    "</select><div id=list></div></aside><section class=content>" +
    row(
      b("مرور ایده‌ها", "Layers", () => {
        overview = true;
        render();
      }),
      b("مدخل تازه", "Plus", addEntry, "primary"),
      b("ورود M01", "", bulk),
      ib("Replace", "جایگزینی در ایده‌ها", replaceI),
      ib("Download", "خروجی مدخل‌های فیلترشده", () =>
        download(md(active()), "ideas.md"),
      ),
      ib("Trash", "سطل زباله", trash),
    ) +
    "<div id=entry></div></section>";
  $("ori").onchange = (e) => {
    ori = origins[e.target.selectedIndex - 1] || "";
    overview = true;
    render();
  };
  $("stat").onchange = (e) => {
    statusFilter = states[e.target.selectedIndex - 1] || "";
    overview = true;
    render();
  };
  $("filter").oninput = (e) => {
    if (!overview) {
      overview = true;
      drawEntry();
    }
    filter = e.target.value;
    listI();
  };
  $("cats").onchange = (e) => {
    cat = e.target.selectedIndex ? e.target.value : "";
    overview = true;
    current = p.entries.indexOf(active()[0]);
    render();
  };
  $("topics").onchange = (e) => {
    topic = e.target.selectedIndex ? e.target.value : "";
    overview = true;
    current = p.entries.indexOf(active()[0]);
    render();
  };
  listI();
  drawEntry();
}
function showItems() {
  const a = active();
  $("amount").textContent = fa(a.length) + " مدخل";
  $("grid").innerHTML =
    a
      .map(
        (x) =>
          '<article class=idea data-id="' +
          esc(x.id) +
          '">' +
          row(
            b(x.title || "بدون عنوان", "", () => openI(x), "ideaTitle"),
            ib(stash.has(x.id) ? "Check" : "Plus", "انتخاب برای پرامپت", () => {
              stash.has(x.id) ? stash.delete(x.id) : stash.add(x.id);
              showItems();
            }),
          ) +
          "<small>" +
          esc([...x.cats, ...x.topics].join(" • ")) +
          "</small>" +
          x.lines
            .filter(okLine)
            .map(
              (l) =>
                '<div class=point><span title="' +
                esc(labels[codes.indexOf(l.origin)]) +
                '" class="tag' +
                esc(l.origin) +
                '">' +
                icon(glyphs[codes.indexOf(l.origin)] || "HelpCircle") +
                "</span><div>" +
                esc(l.text) +
                "</div><small>" +
                esc(l.state) +
                "</small></div>",
            )
            .join("") +
          "</article>",
      )
      .join("") ||
    "<p class=muted>مدخلی برای نمایش نیست. با یک بند شروع کن.</p>";
  $("grid")
    .querySelectorAll("article")
    .forEach(
      (el, i) =>
        (el.onclick = (e) => {
          if (!e.target.closest("button") && !getSelection().toString())
            openI(a[i]);
        }),
    );
}
function openI(x) {
  offset = document.querySelector(".content").scrollTop;
  overview = false;
  current = p.entries.indexOf(x);
  render();
}
function board() {
  $("entry").innerHTML =
    "<div class=capture>" +
    ta("quick", "", 2) +
    row(
      "<select id=qo>" +
        options(origins.map((o) => labels[codes.indexOf(o)])) +
        "</select>",
      b("ثبت سریع", "Plus", quick, "primary"),
      "<small>Ctrl + Enter</small>",
    ) +
    "</div>" +
    row(
      "<h3 id=amount></h3>",
      b("پیوسته", "FileText", () => layout(false), "push"),
      b("کارتی", "Layers", () => layout(true)),
    ) +
    "<div id=grid></div>";
  function layout(cards) {
    localStorage.cards = cards ? "1" : "";
    $("grid").className = cards ? "cards" : "";
  }
  function quick() {
    let text = $("quick").value.trim();
    if (!text) return;
    const x = entry();
    x.lines[0] = {
      text,
      state: statusFilter || "باز",
      origin: origins[$("qo").selectedIndex],
    };
    if (cat && cat !== "ورودی‌ها") x.cats = [cat];
    if (topic) x.topics = [topic];
    p.entries.unshift(x);
    changed();
    filter = "";
    $("filter").value = "";
    $("quick").value = "";
    listI();
    $("quick").focus();
    toast("مدخل ثبت شد");
  }
  $("quick").placeholder = "ایده‌ای بنویس یا اینجا بچسبان…";
  $("quick").onkeydown = (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) quick();
  };
  layout(!!localStorage.cards);
  showItems();
  document.querySelector(".content").scrollTop = offset;
  offset = 0;
}
function listI() {
  if (overview && $("grid")) showItems();
  $("list").innerHTML = active()
    .map((x) =>
      b(
        nameOf(x),
        "",
        () => {
          openI(x);
        },
        "item " + (p.entries[current] === x ? "active" : ""),
      ),
    )
    .join("");
}
function drawEntry() {
  if (overview) return board();
  const x = p.entries[current];
  if (!x) {
    $("entry").innerHTML =
      "<h2>از یک بند شروع کن</h2>برای ثبت ایده نیازی به عنوان و دسته نداری.";
    return;
  }
  $("entry").innerHTML =
    "<br>" +
    input("et", x.title, "عنوان اختیاری") +
    row(
      input("ec", x.cats.join("، "), "دسته‌ها، با ویرگول"),
      input("ep", x.topics.join("، "), "موضوع‌ها، با ویرگول"),
    ) +
    "<datalist id=categories>" +
    options(cats) +
    "</datalist><small>Enter بند تازه می‌سازد. برای خط بعد در همین بند Shift + Enter بزن.</small>" +
    x.lines
      .map(
        (l, i) =>
          "<div class=block>" +
          ta("l" + i, l.text, 2) +
          row(
            b(
              labels[codes.indexOf(l.origin)] || "نامشخص",
              glyphs[codes.indexOf(l.origin)],
              () =>
                modal(
                  "منشأ ایده",
                  origins
                    .map((o) =>
                      b(
                        labels[codes.indexOf(o)],
                        glyphs[codes.indexOf(o)],
                        () => {
                          l.origin = o;
                          changed();
                          close();
                          drawEntry();
                        },
                        "item tag" + o,
                      ),
                    )
                    .join(""),
                ),
              "tag" + l.origin,
            ),
            "<select id=s" + i + ">" + options(states, l.state) + "</select>",
            ib("ArrowUpRight", "مدخل مستقل", () => {
              if (x.lines.length > 1) {
                let y = entry();
                y.lines = x.lines.splice(i, 1);
                p.entries.push(y);
                changed();
                listI();
                drawEntry();
              }
            }),
            ib("Ellipsis", "شواهد و تغییر وضعیت", () => evidence(l)),
            ib("Trash", "حذف بند", async () => {
              if (await approve("این بند به سطل زباله برود؟")) {
                (p.bin ??= []).push({ ...entry(), lines: [l] });
                x.lines.splice(i, 1);
                if (!x.lines.length) x.lines.push(line());
                changed();
                drawEntry();
              }
            }),
          ) +
          "</div>",
      )
      .join("") +
    row(
      b("ادغام با مدخل دیگر", "Layers", () => mergeI(x)),
      b("بند جدید", "Plus", () => add(x.lines.length)),
      b(
        stash.has(x.id) ? "حذف از انتخاب" : "انتخاب برای پرامپت",
        "Check",
        () => {
          stash.has(x.id) ? stash.delete(x.id) : stash.add(x.id);
          drawEntry();
        },
      ),
      ib("Trash", "حذف مدخل", () => {
        (p.bin ??= []).push(...p.entries.splice(current, 1));
        current = 0;
        changed();
        render();
      }),
    );
  function add(i) {
    x.lines.splice(i, 0, line());
    changed();
    drawEntry();
    $("l" + i).focus();
  }
  $("et").oninput = (e) => {
    x.title = e.target.value;
    changed();
    listI();
  };
  $("ec").setAttribute("list", "categories");
  for (let [id, key] of [
    ["ec", "cats"],
    ["ep", "topics"],
  ])
    $(id).oninput = (e) => {
      x[key] = e.target.value
        .split(/[،,]/)
        .map((s) => s.trim())
        .filter(Boolean);
      changed();
      listI();
    };
  x.lines.forEach((l, i) => {
    let w = $("l" + i);
    w.placeholder = "متن بند…";
    w.oninput = () => {
      l.text = w.value;
      changed();
      listI();
    };
    w.onkeydown = (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        add(i + 1);
      }
    };
    $("s" + i).onchange = (e) => {
      (l.log ??= []).push({ from: l.state, to: e.target.value, t: Date.now() });
      l.state = e.target.value;
      changed();
    };
  });
}
function mergeI(x) {
  modal(
    "انتقال بندها به انتهای مدخل زیر",
    p.entries
      .filter((y) => y !== x)
      .map((y) =>
        b(
          nameOf(y),
          "",
          () => {
            y.lines.push(...x.lines);
            for (let k of ["cats", "topics"])
              y[k] = [...new Set([...x[k], ...y[k]])];
            p.entries.splice(p.entries.indexOf(x), 1);
            current = p.entries.indexOf(y);
            changed();
            commit();
          },
          "item",
        ),
      )
      .join("") || "مدخل دیگری نیست",
  );
}
function evidence(l) {
  modal(
    "جزئیات بند",
    ["شاهد منشأ", "شاهد تصمیم", "توضیح"]
      .map((t, i) => t + ta("ev" + i, l.notes?.[i], 2))
      .join("") +
      b("ثبت", "Check", () => {
        l.notes ??= [];
        for (let i = 0; i < 3; i++) l.notes[i] = $("ev" + i).value;
        changed();
        close();
      }) +
      (l.log || [])
        .map(
          (x) => "<p>" + esc(at(x.t) + " · " + x.from + " به " + x.to) + "</p>",
        )
        .join(""),
  );
}
function trash() {
  modal(
    "بازیابی",
    (p.bin || [])
      .map((x, i) =>
        b(
          nameOf(x),
          "",
          () => {
            p.entries.unshift(...p.bin.splice(i, 1));
            current = 0;
            changed();
            commit();
          },
          "item",
        ),
      )
      .join("") || "خالی است",
  );
}
function bulk() {
  modal(
    "ورود از M01",
    ta("raw", "", 10) +
      b("بررسی", "", () => {
        const arr = $("raw")
          .value.split(/^###\s+/m)
          .slice(1)
          .map((s) => {
            let [t, ...a] = s.trim().split(/^[-*] +/m);
            const val = (n) =>
              a
                .find((x) => x.startsWith(n + ":"))
                ?.slice(n.length + 1)
                .trim() || "";
            let v = oldEntry([
              t.trim(),
              val("متن ایده"),
              val("منشأ").replace(/[\[\]]/g, ""),
              val("وضعیت"),
              val("شاهد منشأ"),
              val("شاهد تصمیم"),
              val("توضیح"),
              val("برچسب"),
              val("مدل"),
              val("دسته"),
            ]);
            let l = v.lines[0];
            if (!origins.includes(l.origin)) l.origin = "؟";
            if (!states.includes(l.state)) l.state = "بررسی‌نشده";
            return v;
          });
        if (!arr.length) return alert("عنوان هر مدخل باید با ### شروع شود.");
        modal(
          "ورود منتخب",
          arr
            .map(
              (x, i) =>
                "<label><input id=a" +
                i +
                " type=checkbox checked>" +
                esc(nameOf(x)) +
                "</label><pre>" +
                esc(md([x])) +
                "</pre>" +
                "<select id=o" +
                i +
                ">" +
                options(origins, x.lines[0].origin) +
                "</select><select id=state" +
                i +
                ">" +
                options(states, x.lines[0].state) +
                "</select>",
            )
            .join("") +
            b("ثبت", "Check", () => {
              arr.forEach((x, i) => {
                x.lines[0].origin = $("o" + i).value;
                x.lines[0].state = $("state" + i).value;
              });
              p.entries.unshift(...arr.filter((x, i) => $("a" + i).checked));
              current = 0;
              cat = topic = filter = "";
              changed();
              commit();
            }),
        );
      }),
  );
}
function replaceI() {
  modal(
    "جایگزینی در عنوان و متن بندهای فیلترشده",
    input("from", "", "عبارت جست‌وجو") +
      input("to", "", "جایگزین") +
      b("بررسی", "Search", async () => {
        let f = $("from").value,
          t = $("to").value;
        if (!f) return;
        let items = active(),
          n = items
            .flatMap((x) => [x.title, ...x.lines.map((l) => l.text)])
            .reduce((a, s) => a + s.split(f).length - 1, 0);
        if (n && (await approve(fa(n) + " مورد تغییر کند؟"))) {
          seal();
          p.undoI = structuredClone(p.entries);
          for (let x of items) {
            x.title = x.title.split(f).join(t);
            for (let l of x.lines) l.text = l.text.split(f).join(t);
          }
          changed();
          commit();
        } else if (!n) alert("پیدا نشد");
      }) +
      (p.undoI
        ? b("بازیابی کل ایده‌ها به پیش از جایگزینی", "", async () => {
            if (await approve("کل ایده‌ها به حالت قبلی برگردند؟")) {
              seal();
              p.entries = p.undoI;
              delete p.undoI;
              changed();
              commit();
            }
          })
        : ""),
  );
}
import { openSearchPanel } from "@codemirror/search";
function find(v) {
  v.focus();
  openSearchPanel(v);
}
function searchAll(scope = "همه") {
  modal(
    "جست‌وجوی فقط‌خواندنی",
    input("term", "", "عبارت") +
      "<select id=scope>" +
      options(
        ["همه", "متن‌ها", "ایده‌ها", "یادداشت‌ها", "تاریخچه", "حذفیات"],
        scope,
      ) +
      "</select><div id=hits></div>",
  );
  $("term").focus();
  let delay;
  $("term").oninput = $("scope").onchange = () => {
    clearTimeout(delay);
    delay = setTimeout(() => {
      if ($("hits")) runSearch();
    }, 250);
  };
  function runSearch() {
    const q = $("term").value,
      s = $("scope").value,
      results = new Map();
    function hit(k, n, t) {
      if (!q || !t.includes(q) || (s !== "همه" && s !== k)) return;
      let i = t.indexOf(q),
        v = t.slice(Math.max(0, i - 45), i + q.length + 54);
      results.set(
        k + n + v,
        "<small>" + esc(k + " · " + n) + "</small><pre>" + esc(v) + "</pre>",
      );
    }
    for (let a of [...p.drafts, ...p.pads]) {
      hit("متن‌ها", a.name, a.text);
      for (const note of a.notes || []) hit("یادداشت‌ها", a.name, note.note);
      if (q && (s === "تاریخچه" || s === "همه")) {
        let txt = a.text;
        for (const ev of a.events.slice().reverse()) {
          if (ev.kind === "منشأ") continue;
          for (let j = ev.changes.length - 1; j >= 0; j--) {
            const c = ev.changes[j];
            txt = txt.slice(0, c.at) + c.was.text + txt.slice(c.at + c.len);
          }
          hit("تاریخچه", a.name, txt);
        }
        for (const v of a.history || []) hit("تاریخچه", a.name, v.text);
      }
      for (let e of a.events)
        for (let c of e.changes) {
          if (e.kind !== "منشأ") hit("حذفیات", a.name, c.was.text);
          hit("تاریخچه", a.name, c.add);
        }
    }
    for (let x of p.entries) hit("ایده‌ها", nameOf(x), md([x]));
    $("hits").innerHTML =
      fa(results.size) +
      " نتیجه<hr>" +
      [...results.values()].slice(0, 100).join("");
  }
}
const types = ["کار", "نقش", "قرارداد"];
function roleOf(x) {
  return (
    x.kind ||
    (/^IN/.test(x.name) ? "قرارداد" : /^R[0-9]/.test(x.name) ? "نقش" : "کار")
  );
}
function prompts() {
  const current = data.prompts[idx];
  const listing = (archived) =>
    data.prompts
      .map((x, i) => ({ x, i }))
      .filter(({ x }) => !!x.archived === archived)
      .sort((a, b) => Number(!!b.x.star) - Number(!!a.x.star))
      .map(({ x, i }) =>
        b(
          (x.star ? "★  " : "") + x.name,
          "",
          () => {
            idx = i;
            render();
          },
          "item " + (idx === i ? "active" : ""),
        ),
      )
      .join("");

  $("main").innerHTML =
    "<aside>" +
    b("قالب تازه", "Plus", () => edit(-1), "item") +
    input("promptFind", "", "پیدا کردن پرامپت…") +
    listing(false) +
    (data.prompts.some((t) => t.archived)
      ? "<details id=oldPrompts " +
        (current.archived ? "open" : "") +
        "><summary>قالب‌های پیشین</summary>" +
        listing(true) +
        "</details>"
      : "") +
    "</aside><section class=content>" +
    row(
      title(data.prompts[idx].name),
      b(
        data.prompts[idx].star ? "★" : "☆",
        "",
        () => {
          data.prompts[idx].star = !data.prompts[idx].star;
          if (current.star) current.archived = false;
          commit();
        },
        "star",
      ),
      ib("PenLine", "ویرایش", () => edit(idx)),
    ) +
    (current.hint ? "<p class=tip>" + esc(current.hint) + "</p>" : "") +
    "<details class=roles><summary>افزودن قرارداد یا نقش</summary>" +
    data.prompts
      .map((x, i) =>
        i === idx || x.archived || roleOf(x) === "کار"
          ? ""
          : "<label><input class=add type=checkbox value=" +
            i +
            ">" +
            esc(x.name) +
            "<small>" +
            roleOf(x) +
            "</small>" +
            "</label>",
      )
      .join("") +
    "</details><div id=slots></div>پیام نهایی" +
    ta("out", "", 10) +
    b("کپی پیام", "Copy", () => copy($("out").value), "primary") +
    "</section>";
  if (current.code === "A3") document.querySelector(".roles").remove();
  $("promptFind").oninput = (e) => {
    if ($("oldPrompts"))
      $("oldPrompts").open = !!e.target.value || !!current.archived;
    document.querySelectorAll("aside .item").forEach((el, j) => {
      if (j)
        el.style.display = el.textContent.includes(e.target.value)
          ? ""
          : "none";
    });
  };
  function edit(i) {
    let t = data.prompts[i];
    function put(j) {
      let v = {
        ...(j >= 0 ? t : {}),
        archived: false,
        name: $("name").value,
        text: $("temp").value,
        kind: $("kind").value,
        star: t?.star,
      };
      if (!v.name) return;
      idx = j < 0 ? data.prompts.length : j;
      data.prompts[idx] = v;
      commit();
    }
    modal(
      "قالب • متغیر با {{نام}}",
      input("name", t?.name, "نام پرامپت") +
        "<select id=kind>" +
        options(types, roleOf(t || { name: "" })) +
        "</select>" +
        ta("temp", templateText(t?.text ?? ""), 12) +
        b("ذخیره", "", () => put(i)) +
        b("نسخهٔ جدید", "", () => put(-1)),
    );
  }
  let [a, z] = selected(),
    items = stash.size ? p.entries.filter((x) => stash.has(x.id)) : p.entries;
  const only = (v) =>
    md(
      items
        .map((x) => ({ ...x, lines: x.lines.filter((l) => l.state === v) }))
        .filter((x) => x.lines.length),
    );
  let vals = {
    selection: d.text.slice(a, z),
    draft: d.text,
    before: d.text.slice(0, a),
    after: d.text.slice(z),
    fixed: only("قطعی"),
    open: only("باز"),
    rejected: only("ردشده"),
    ideas: md(items),
    paragraph:
      d.text.slice(0, a).split("\n").at(-1) + d.text.slice(a).split("\n")[0],
    scratch: p.pads[p.pad].text,
  };
  const choices = {
    اختیار: ["تکمیل", "فقط موجود", "آزاد"],
    تعداد: ["۳", "۴", "۵"],
    تنوع: ["هر دو", "محتوا", "روایت"],
  };
  const labels = {
    selection: "متن انتخابی",
    draft: "کل درفت",
    before: "پیش از انتخاب",
    after: "پس از انتخاب",
    scratch: "کنار دست",
    ideas: "سیاهه",
    fixed: "قطعی",
    rejected: "ردشده",
    open: "باز",
    paragraph: "بند جاری",
    محدوده: "محدودهٔ اختیاری",
    قطعی: "تصمیم‌های قطعی" + (stash.size ? " از مدخل‌های منتخب" : ""),
    زمینه: "زمینهٔ نزدیک",
  };
  const reads = {
    انتخاب: d.text.slice(a, z),
    "تا مکان‌نما": d.text.slice(0, z),
    "کل درفت": d.text,
  };
  const right = d.text.slice(z).replace(/^\n/, "").split("\n")[0];
  const left = d.text.slice(0, a).replace(/\n$/, "").split("\n").at(-1);
  Object.assign(vals, {
    خوانش: a !== z ? reads["انتخاب"] : reads["کل درفت"],
    زمینه: [left && "قبل — " + left, right && "بعد — " + right]
      .filter(Boolean)
      .join("\n"),
    قطعی: items
      .flatMap((t) =>
        t.lines.filter((l) => l.state === "قطعی").map((l) => l.text),
      )
      .join("\n"),
    تعداد: current.code === "W02" ? "۵" : "۳",
  });
  let slots = [];
  let readMode = a !== z ? "انتخاب" : "کل درفت";
  function fill() {
    slots.forEach((n, i) => (vals[n] = $("v" + i).value));
    let parts = [
        ...Array.from(
          document.querySelectorAll(".add:checked"),
          (x) => data.prompts[x.value],
        ),
        current,
      ],
      s = parts.map((t) => templateText(t.text)).join("\n\n"),
      names = [
        ...new Set(Array.from(s.matchAll(/{{([^{}]+)}}/g), (m) => m[1])),
      ];
    slots = names;
    $("slots").innerHTML = names
      .map((n, i) => {
        const v = Object.hasOwn(vals, n) ? vals[n] : "";
        const choice = Object.hasOwn(choices, n);
        return (
          '<div class="' +
          (choice ? "choice" : "slot") +
          '"><label for="v' +
          i +
          '">' +
          esc(Object.hasOwn(labels, n) ? labels[n] : n) +
          "</label>" +
          (n === "خوانش"
            ? "<select id=readMode>" +
              options(Object.keys(reads), readMode) +
              "</select>"
            : "") +
          (choice
            ? "<select id=v" + i + ">" + options(choices[n], v) + "</select>"
            : ta("v" + i, v, n === "خوانش" ? 6 : 2)) +
          "</div>"
        );
      })
      .join("");
    if ($("readMode"))
      $("readMode").onchange = (e) => {
        readMode = e.target.value;
        $("v" + slots.indexOf("خوانش")).value = reads[readMode];
        update();
      };
    const update = () => {
      $("out").value = compose(
        parts,
        Object.fromEntries(names.map((n, i) => [n, $("v" + i).value])),
      );
    };
    $("slots").oninput = $("slots").onchange = update;
    const mode = $("v" + names.indexOf("اختیار")),
      variety = $("v" + names.indexOf("تنوع"));
    if (mode && variety) {
      const sync = () => {
        const limited = mode.value === "فقط موجود";
        if (limited) variety.value = "روایت";
        variety.disabled = limited;
        update();
      };
      mode.onchange = sync;
      sync();
    }
    update();
  }
  document.querySelectorAll(".add").forEach((e) => (e.onchange = fill));
  fill();
}
function backup() {
  download(JSON.stringify(data), "Siaheh-" + Date.now() + ".json");
}
function settings() {
  modal(
    "تنظیمات",
    input("pname", p.name) +
      row(
        b("تغییر نام", "", async () => {
          p.name = $("pname").value || p.name;
          commit();
        }),
        b("روشن / تیره", "Sun", () => {
          localStorage.theme = document.body.classList.toggle("dark")
            ? "dark"
            : "";
        }),
        b("قلم بزرگ‌تر", "", () => size(1)),
        b("کوچک‌تر", "", () => size(-1)),
      ) +
      "<hr>" +
      b("پشتیبان کامل", "Download", backup) +
      '<p>بازیابی کل فضای کار از JSON</p><input type=file id=file accept=".json"><hr>' +
      (local
        ? "نسخهٔ محلی • فقط در همین مرورگر"
        : row(
            b("خروج", "", logout),
            b("حذف تغییرات محلی و بازخوانی سرور", "", async () => {
              if (await approve("تغییرات محلی کنار گذاشته شود؟")) {
                backup();
                discard();
              }
            }),
          )),
  );
  $("file").onchange = async (e) => {
    try {
      let v = convert(JSON.parse(await e.target.files[0].text()));
      if (await approve("تمام اطلاعات جایگزین شود؟")) {
        backup();
        Object.assign(data, v);
        idx = 0;
        changeProject(0);
        save();
      }
    } catch {
      alert("پشتیبان نامعتبر");
    }
  };
}
function size(n) {
  let z = Math.min(32, Math.max(14, +localStorage.fontSize || 20));
  localStorage.fontSize = z + n;
  document.body.style.setProperty("--size", z + n + "px");
}
document.addEventListener(
  "keydown",
  (e) => {
    if (locked || $("box").open) return;
    if (e.key === "Escape") document.body.classList.remove("focus");
    if (e.ctrlKey || e.metaKey) {
      if (e.altKey && e.key.toLowerCase() === "h" && view) {
        e.preventDefault();
        localHistory();
        return;
      }
      let k = e.key.toLowerCase();
      if (e.shiftKey && k === "f") {
        e.preventDefault();
        e.stopPropagation();
        searchAll();
      } else if (!page && k === "h") {
        e.preventDefault();
        find(side?.hasFocus ? side : view);
      } else if (k === "s") {
        e.preventDefault();
        save();
        toast("ذخیرهٔ خودکار فعال است");
      }
    }
  },
  true,
);
if (localStorage.theme) document.body.classList.add("dark");
size(0);
start(
  {
    projects: [newProject("داستان اول")],
    prompts: structuredClone(seed),
    promptEdition: 6,
  },
  (x) => {
    data = convert(x);
    render();
  },
).catch((e) => ($("root").textContent = e.message));
