import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const workspaceDir = "E:/CHECO26/Meeting20260910";
const sourcePath = `${workspaceDir}/revised/China_environment_NSDM_ERA5EX_full.pptx`;
const candidatePath = `${workspaceDir}/build/slide15_revision/candidate_slide15_revised.pptx`;
const finalPath = `${workspaceDir}/revised/China_environment_NSDM_ERA5EX_full_slide15_revised.pptx`;
const stagingDir = `${workspaceDir}/build/slide15_revision/finalizer`;
const SKILL_DIR = "C:/Users/LQ/.codex/plugins/cache/openai-primary-runtime/presentations/26.905.11957/skills/presentations";
const pythonExecutable = "C:/Users/LQ/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe";

const { finalizePresentation } = await import(pathToFileURL(
  path.join(SKILL_DIR, "container_tools/artifact_tool_utils.mjs"),
).href);

await fs.mkdir(stagingDir, { recursive: true });
await fs.mkdir(path.dirname(finalPath), { recursive: true });

const result = await finalizePresentation({
  workspaceDir,
  candidatePath,
  finalPath,
  explicitTotalSlideCount: 22,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [],
  pythonExecutable,
  integrityValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_package_integrity.py"),
  layoutValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_layout_geometry.py"),
  layoutArgs: [
    "--expected-slide-size-emu", "12192000,6858000",
    "--validate-bullet-geometry",
    "--validate-heading-fit",
  ],
  fontPolicy: {
    basis: "reference",
    families: ["Calibri"],
    referencePath: sourcePath,
    referenceSha256: "0f4ed2dd6aa982c49aacf5fd498381237b8d6e6c246c85323436503d90ec7594",
  },
  verifyArtifactToolImport: true,
  receiptPath: path.join(stagingDir, "China_environment_NSDM_ERA5EX_full_slide15_revised.validation.json"),
});

console.log(JSON.stringify(result, null, 2));
