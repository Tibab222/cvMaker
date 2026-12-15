import { describe, expect, it } from "vitest";
import { bufferToFloat32Array, cosineSimilarity } from "./math";

describe("cosineSimilarity", () => {
    it("returns 1 for vectors pointing the same way", () => {
        expect(cosineSimilarity(new Float32Array([1, 2]), new Float32Array([2, 4]))).toBeCloseTo(1);
    });

    it("returns 0 for perpendicular vectors", () => {
        expect(cosineSimilarity(new Float32Array([1, 0]), new Float32Array([0, 1]))).toBeCloseTo(0);
    });

    it("returns -1 for opposite vectors", () => {
        expect(cosineSimilarity(new Float32Array([1, 0]), new Float32Array([-1, 0]))).toBeCloseTo(-1);
    });

    it("returns 0 when one or both vectors are all zeros", () => {
        expect(cosineSimilarity(new Float32Array([0, 0]), new Float32Array([1, 2]))).toBe(0);
        expect(cosineSimilarity(new Float32Array([1, 2]), new Float32Array([0, 0]))).toBe(0);
        expect(cosineSimilarity(new Float32Array([0, 0]), new Float32Array([0, 0]))).toBe(0);
    });
});

describe("bufferToFloat32Array", () => {
    it("reads back the floats written into a buffer", () => {
        const buffer = Buffer.from(new Float32Array([1, 2, 3]).buffer);
        expect(Array.from(bufferToFloat32Array(buffer))).toEqual([1, 2, 3]);
    });
});
