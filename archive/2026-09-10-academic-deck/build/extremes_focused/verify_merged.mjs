import fs from "node:fs";

const lines = fs
  .readFileSync("final_merged.inspect.ndjson", "utf8")
  .trim()
  .split(/\r?\n/)
  .map((l) => JSON.parse(l));

const slides = [...new Set(lines.filter((r) => r.slide).map((r) => r.slide))].sort(
  (a, b) => a - b,
);
console.log("slide count:", slides.length, "range", slides[0], "-", slides[slides.length - 1]);

const mk = lines.filter((r) => /@@[A-Z0-9]+@@/.test(String(r.text || "")));
console.log(
  "leftover marker textboxes:",
  mk.length,
  mk.map((m) => m.slide + ":" + m.text).join(" | "),
);

for (const n of slides) {
  const tb = lines.filter((r) => r.slide === n && r.kind === "textbox");
  const img = lines.filter((r) => r.slide === n && r.kind === "image");
  const note = lines.filter((r) => r.slide === n && r.kind === "notes")[0];
  const nt = note ? String(note.text || "") : "";
  console.log(
    String(n).padStart(2),
    "tb=" + tb.length,
    "img=" + img.length,
    "noteChars=" + nt.length,
    "EN=" + (/English/.test(nt) ? "Y" : "N"),
    "ZH=" + (/中文/.test(nt) ? "Y" : "N"),
    "src=" + (/\[Sources\]/.test(nt) ? "Y" : "N"),
    "|",
    tb[0] ? String(tb[0].text || "").slice(0, 44).replace(/\n/g, " ") : "(none)",
  );
}
