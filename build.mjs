import fs from "node:fs";
import { build } from "esbuild";
const read = (f) => fs.readFileSync(f, "utf8");
let js = (
  await build({
    entryPoints: ["src/app.js"],
    bundle: true,
    format: "iife",
    write: false,
    minify: true,
  })
).outputFiles[0].text;
const font = (name, f) =>
  "@font-face{font-family:" +
  name +
  ";src:url(data:font/woff2;base64," +
  fs.readFileSync("fonts/" + f + ".woff2").toString("base64") +
  ")}";
let html =
  '<!doctype html><html dir=rtl lang=fa><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>سیاهه • دفتر داستان</title><style>' +
  font("Sahel", "Sahel") +
  font("Vazir", "Vazirmatn-Regular") +
  read("src/style.css") +
  "</style><body><div id=root></div><dialog id=box></dialog><div id=toast></div><script>" +
  js.replaceAll("</script", "<\\/script") +
  "</script></body></html><!--" +
  read("fonts/LICENSE") +
  read("fonts/OFL.txt") +
  "-->";
fs.writeFileSync("public/index.html", html);
