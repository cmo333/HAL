import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import discoverySchema from "../src/models/discoveryOutput.schema.json";

describe("discovery output schema", () => {
  it("validates fixture output", () => {
    const fixturePath = path.join(process.cwd(), "tests", "fixtures", "discovery_output.json");
    const data = JSON.parse(fs.readFileSync(fixturePath, "utf-8"));
    const ajv = new Ajv({ allErrors: true, strict: false });
    addFormats(ajv);
    const validate = ajv.compile(discoverySchema);
    const valid = validate(data);
    expect(valid).toBe(true);
  });
});
