import { FileBlob, PresentationFile } from "@oai/artifact-tool";
const p = await PresentationFile.importPptx(await FileBlob.load("E:/CHECO26/Meeting20260910/revised/China_environment_NSDM_ERA5EX_extremes_focused.pptx"));
const recs = (await p.inspect({ kind: "textbox,notes", maxChars: 500000 })).ndjson.trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
console.log("slides:", p.slides.count);
for (let s = 1; s <= p.slides.count; s++) {
  const tb = recs.filter(r => r.slide === s && r.kind === "textbox");
  const notes = recs.filter(r => r.slide === s && r.kind === "notes");
  console.log(s, "|", String(tb[0]?.text || "").slice(0, 55), "| boxes:", tb.length, "| notes:", notes.length ? String(notes[0].text).split("\n")[0] : "none");
}
