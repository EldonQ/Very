import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const skillDir = "C:/Users/LQ/.codex/plugins/cache/openai-primary-runtime/presentations/26.905.11957/skills/presentations";
const workspaceDir = "E:/CHECO26/Meeting20260910";
const candidatePath = `${workspaceDir}/build/extremes_species_revision/candidate_extremes_species_revision.pptx`;
const finalPath = `${workspaceDir}/revised/China_environment_NSDM_ERA5EX_extremes_species_revised_final.pptx`;
const stagingDir = `${workspaceDir}/build/extremes_species_revision/finalizer`;
const receiptPath = `${stagingDir}/validation_final.json`;

const { finalizePresentation } = await import(pathToFileURL(
  path.join(skillDir, "container_tools/artifact_tool_utils.mjs"),
).href);

await fs.mkdir(stagingDir, { recursive: true });

const result = await finalizePresentation({
  workspaceDir,
  candidatePath,
  finalPath,
  pythonExecutable: "C:/Users/LQ/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe",
  integrityValidatorPath: path.join(skillDir, "container_tools/inspect_presentation_package_integrity.py"),
  layoutValidatorPath: path.join(skillDir, "container_tools/inspect_presentation_layout_geometry.py"),
  layoutArgs: [
    "--expected-slide-size-emu", "12192000,6858000",
    "--validate-bullet-geometry",
    "--validate-heading-fit",
  ],
  explicitTotalSlideCount: 24,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [],
  fontPolicy: {
    basis: "user_request",
    families: ["Times New Roman"],
    scriptFonts: { ea: "SimSun" },
  },
  verifyArtifactToolImport: true,
  receiptPath,
});

console.log(JSON.stringify(result, null, 2));
