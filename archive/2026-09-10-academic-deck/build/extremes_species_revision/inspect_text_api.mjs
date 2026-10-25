import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const source = "E:/CHECO26/Meeting20260910/revised/China_environment_NSDM_ERA5EX_full_slide15_revised.pptx";
const presentation = await PresentationFile.importPptx(await FileBlob.load(source));
const snapshot = await presentation.inspect({ kind: "textbox", include: "id,slide,text,bbox", maxChars: 10000 });
console.log(snapshot.ndjson);
const records = String(snapshot.ndjson).trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
const first = records.find((item) => typeof item.text === "string" && item.text.length > 0);
const shape = presentation.resolve(first.id);
console.log(JSON.stringify({ id: first.id, text: first.text, style: shape.text.style, textKeys: Object.keys(shape.text) }, null, 2));
const range = shape.text.getRange(0, Math.min(5, first.text.length));
console.log(JSON.stringify({ rangeKeys: Object.keys(range), range }, null, 2));
