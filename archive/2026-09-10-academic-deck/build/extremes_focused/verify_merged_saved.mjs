import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const src =
  "E:/CHECO26/Meeting20260910/revised/China_environment_NSDM_ERA5EX_extremes_species_merged_final.pptx";
const presentation = await PresentationFile.importPptx(await FileBlob.load(src));
console.log("re-imported slides:", presentation.slides.count);

const parsed = (await presentation.inspect({ kind: "slide,textbox,notes", maxChars: 900000 }))
  .ndjson.trim()
  .split(/\r?\n/)
  .filter(Boolean)
  .map((l) => JSON.parse(l));

let missing = 0;
for (let n = 1; n <= presentation.slides.count; n += 1) {
  const note = parsed.find((r) => r.slide === n && r.kind === "notes");
  const t = String(note?.text || "");
  if (!/English/.test(t) || !/中文/.test(t) || !/\[Sources\]/.test(t)) {
    missing += 1;
    console.log("slide", n, "notes incomplete");
  }
}
console.log("slides with incomplete notes:", missing);
