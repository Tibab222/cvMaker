import * as fs from "fs";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Skills } from "../../shared/Skills.interface";
import { updateSection } from "./updateSection";

const paths = vi.hoisted(() => ({ profilesDir: "" }));

vi.mock("../main.dev", () => ({
    get profilesDir() {
        return paths.profilesDir;
    },
}));
vi.mock("../services/VectorService", () => ({ VectorService: { getInstance: () => ({}) } }));

const PROFILE_ID = "Alice_Martin_en";

describe("updateSection", () => {
    beforeEach(() => {
        paths.profilesDir = fs.mkdtempSync(path.join(os.tmpdir(), "cvmaker-profiles-"));
        fs.mkdirSync(path.join(paths.profilesDir, PROFILE_ID));
    });

    afterEach(() => {
        fs.rmSync(paths.profilesDir, { recursive: true, force: true });
    });

    it("writes the section into the profile folder", async () => {
        const skills: Skills[] = [{ id: "s1", name: "TypeScript" }];

        await updateSection(PROFILE_ID, "skills", skills);

        const file = path.join(paths.profilesDir, PROFILE_ID, "skills.json");
        expect(JSON.parse(fs.readFileSync(file, "utf-8"))).toEqual(skills);
    });
});
