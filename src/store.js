import { gzipSync, gunzipSync, strToU8, strFromU8 } from "fflate";
export let locked = false,
  local = location.protocol === "file:",
  db;
let rev = 0,
  app,
  dirty = false,
  sending = false,
  blocked = false,
  timer,
  seq = 0,
  base = local ? "offline" : "cloud",
  status = "";
export function notify(t) {
  status = t;
  let e = document.querySelector("#status");
  if (e) e.textContent = t;
}
export function refresh() {
  notify(status);
}
export async function api(method, body) {
  const res = await fetch("/api/book", {
    method,
    headers: { "Content-Type": "application/json", "X-Siaheh": "1" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw res.status;
  return res.json();
}
function pack(obj) {
  const bytes = gzipSync(strToU8(JSON.stringify(obj)), { level: 3 });
  let s = "";
  for (let i = 0; i < bytes.length; i += 32000)
    s += String.fromCharCode(...bytes.subarray(i, i + 32000));
  return { gz: btoa(s) };
}
const unpack = (v) =>
  v?.gz
    ? JSON.parse(
        strFromU8(
          gunzipSync(Uint8Array.from(atob(v.gz), (c) => c.charCodeAt(0))),
        ),
      )
    : v;
function disk(pending) {
  const tx = db.transaction("books", "readwrite");
  tx.objectStore("books").put({ rev, data: app, pending }, base);
  let n = ++seq;
  tx.oncomplete = () => {
    if (n === seq && local) notify("ذخیرهٔ محلی");
  };
  tx.onabort = () => notify("خطای ذخیره • پشتیبان بگیر");
}
export function save() {
  if (locked) return;
  dirty = true;
  notify("در حال ذخیره");
  disk(true);
  if (!local) {
    clearTimeout(timer);
    timer = setTimeout(sync, 3500);
  }
}
async function sync() {
  if (!dirty || blocked || sending || local || locked) return;
  dirty = false;
  sending = true;
  try {
    const r = await api("PUT", { rev, data: pack(app) });
    rev = r.rev;
    disk(dirty);
    if (!dirty) notify("همگام شد");
  } catch (e) {
    dirty = true;
    if (e === 409) {
      blocked = true;
      notify("تعارض • پشتیبان بگیر");
      alert(
        "نسخهٔ دیگری روی سرور است. تغییرات این دستگاه محلی ماند. از تنظیمات پشتیبان بگیر و سپس نسخهٔ سرور را باز کن.",
      );
    } else
      notify(
        e === 413 ? "حجم زیاد • ذخیره محلی" : "ذخیره محلی • اتصال را بررسی کن",
      );
  } finally {
    sending = false;
    if (dirty && !blocked) setTimeout(sync, 15000);
  }
}
export function discard() {
  const tx = db.transaction("books", "readwrite");
  tx.objectStore("books").delete(base);
  tx.oncomplete = () => location.reload();
}
export async function logout() {
  if (dirty || sending) return alert("تغییرات هنوز روی سرور نیست");
  await api("POST", { logout: true });
  discard();
}
export async function start(init, render) {
  if (!navigator.locks)
    throw Error("لطفاً از مرورگر جدید و HTTPS یا فایل محلی استفاده کن.");
  await new Promise((resolve) =>
    navigator.locks.request("siaheh-v3", { ifAvailable: true }, (l) => {
      locked = !l;
      resolve();
      if (l) return new Promise(() => {});
    }),
  );
  const req = indexedDB.open("siaheh-v3", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("books");
  db = await new Promise((ok, no) => {
    req.onsuccess = () => ok(req.result);
    req.onerror = no;
  });
  let cache = await new Promise((ok, no) => {
    const r = db.transaction("books").objectStore("books").get(base);
    r.onsuccess = () => ok(r.result);
    r.onerror = no;
  });
  if (!local) {
    let row;
    try {
      row = await api("GET");
    } catch (e) {
      document.getElementById("root").innerHTML =
        '<form id=login><h1>سیاهه</h1><input type=password placeholder="رمز ورود" required><button>ورود</button><small>' +
        (e === 401 ? "" : "اتصال یا پیکربندی سرور را بررسی کن") +
        "</small></form>";
      document.querySelector("form").onsubmit = async (ev) => {
        ev.preventDefault();
        try {
          await api("POST", { password: ev.target.elements[0].value });
          location.reload();
        } catch {
          alert("ورود انجام نشد");
        }
      };
      return;
    }
    rev = row.rev;
    if (cache?.pending) {
      app = cache.data;
      blocked = cache.rev !== rev;
      dirty = true;
    } else app = unpack(row.data);
  } else app = cache?.data;
  app ??= init;
  notify(
    locked
      ? "فقط‌خواندنی"
      : blocked
        ? "تعارض • پشتیبان بگیر"
        : local
          ? "روی این دستگاه"
          : "همگام",
  );
  render(app);
  if (!locked && !blocked && dirty) save();
  if (blocked) alert("نسخهٔ محلی و سرور متفاوت‌اند. از محلی پشتیبان بگیر.");
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) sync();
  });
}
