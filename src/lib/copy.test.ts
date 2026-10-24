import { describe, it, expect } from "vitest";
import { checkLessonCopy } from "./copy";
import { embeddings } from "./embeddings.content";

describe("checkLessonCopy", () => {
  it("reports an empty string", () => {
    expect(checkLessonCopy({ a: "x" }, { a: "" })).toEqual(["fr.a is empty"]);
  });

  it("reports a point decimal in French", () => {
    expect(checkLessonCopy({ n: "0.473" }, { n: "0.473" })).toEqual(["fr.n has a point decimal: 0.473"]);
  });

  it("allows model names and settings that contain a point", () => {
    expect(checkLessonCopy({ m: "bge-small-en-v1.5, hybrid@0.1" }, { m: "bge-small-en-v1.5 et hybrid@0.1" })).toEqual([]);
  });

  it("reports a French line left in English", () => {
    const line = "The search reads every passage";
    expect(checkLessonCopy({ s: line }, { s: line })).toEqual([`fr.s is still English: ${line}`]);
  });

  it("walks nested objects and arrays", () => {
    expect(checkLessonCopy({ a: { b: ["x", "y"] } }, { a: { b: ["x", ""] } })).toEqual(["fr.a.b.1 is empty"]);
  });

  it("passes lesson 3", () => {
    expect(checkLessonCopy(embeddings.en, embeddings.fr)).toEqual([]);
  });
});
