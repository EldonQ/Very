import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const workspaceDir = "E:/CHECO26/Meeting20260910";
const candidatePath = `${workspaceDir}/build/revision/candidate.pptx`;
const sourcePath = `${workspaceDir}/China_river_fish_climate_hydrology.pptx`;
const finalPath = `${workspaceDir}/revised/China_environment_NSDM_extremes_revised.pptx`;
const stagingDir = `${workspaceDir}/build/revision/finalizer`;
const SKILL_DIR = "C:/Users/LQ/.codex/plugins/cache/openai-primary-runtime/presentations/26.904.11930/skills/presentations";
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
  explicitTotalSlideCount: 19,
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
    basis: "design",
    families: ["Calibri", "Calibri Light"],
  },
  verifyArtifactToolImport: true,
  receiptPath: path.join(stagingDir, "China_environment_NSDM_extremes_revised.validation.json"),
});

console.log(JSON.stringify(result, null, 2));
