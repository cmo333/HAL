import fs from "fs/promises";
import path from "path";
import dotenv from "dotenv";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { runDiscovery } from "./discovery/runDiscovery";
import { validateDiscoveryOutput } from "./discovery/discoveryAssembler";
import workflowSchema from "./models/workflowRules.schema.json";

async function main() {
  const command = process.argv[2];

  if (!command) {
    printUsage();
    process.exit(1);
  }

  if (command === "discovery") {
    await runDiscovery();
    return;
  }

  if (command === "validate-artifacts") {
    await validateArtifacts();
    return;
  }

  if (command === "hal") {
    throw new Error("HAL Runner is not implemented yet. Complete Discovery verification first.");
  }

  printUsage();
  process.exit(1);
}

async function validateArtifacts() {
  dotenv.config();
  const artifactsPath = path.join(process.cwd(), "artifacts", "discovery");
  const discoveryOutputPath = path.join(artifactsPath, "discovery_output.json");
  const workflowRulesPath = path.join(artifactsPath, "workflow_rules.json");

  const discoveryOutput = JSON.parse(await fs.readFile(discoveryOutputPath, "utf-8"));
  validateDiscoveryOutput(discoveryOutput);

  const workflowRules = JSON.parse(await fs.readFile(workflowRulesPath, "utf-8"));
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = ajv.compile(workflowSchema);
  const valid = validate(workflowRules);
  if (!valid) {
    const errors = ajv.errorsText(validate.errors);
    throw new Error(`Workflow rules failed schema validation: ${errors}`);
  }

  console.log("Artifacts validated successfully.");
}

function printUsage() {
  console.log("Usage: tsx src/index.ts <discovery|validate-artifacts|hal>");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
