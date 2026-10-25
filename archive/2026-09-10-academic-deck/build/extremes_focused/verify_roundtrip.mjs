import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const a = "E:/CHECO26/Meeting20260910/build/extremes_focused/backup_merged_before_notes3.pptx";
const b = "E:/CHECO26/Meeting20260910/revised/China_environment_NSDM_ERA5EX_extremes_species_merged_final.pptx";

async function profile(p) {
  const pres = await PresentationFile.importPptx(await FileBlob.load(p));
  const rows = (await pres.inspect({ kind: "slide,textbox,image", maxChars: 900000 }))
    .ndjson.trim().split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
  const out = {};
  for (let n = 1; n <= pres.slides.count; n += 1) out[n] = { tb: 0, img: 0 };
  for (const r of rows) {
    if (!out[r.slide]) continue;
    if (r.kind === "textbox") out[r.slide].tb += 1;
    if (r.kind === "image") out[r.slide].img += 1;
  }
  return { count: pres.slides.count, out };
}

const pa = await profile(a);
const pb = await profile(b);
console.log("slides before/after:", pa.count, pb.count);
let diffs = 0;
for (let n = 1; n <= pa.count; n += 1) {
  const x = pa.out[n], y = pb.out[n];
  if (!y || x.tb !== y.tb || x.img !== y.img) {
    diffs += 1;
    console.log("slide", n, "before tb/img", x.tb, x.img, "after tb/img", y ? y.tb : "-", y ? y.img : "-");
  }
}
console.log("slides with shape-count diffs:", diffs);
