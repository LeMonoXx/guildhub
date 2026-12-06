/** @vitest-environment jsdom */
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { useFramedShare } from "./use-framed-share";

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
});

const stageWith = (stageHeight: number, frameHeight: number, bleed: number) => {
  const stage = document.createElement("div");
  const frame = document.createElement("div");
  frame.className = "cinematic-stage";
  frame.style.paddingBottom = `${String(bleed)}px`;
  Object.defineProperty(stage, "clientHeight", { value: stageHeight });
  Object.defineProperty(frame, "clientHeight", { value: frameHeight });
  stage.append(frame);
  document.body.append(stage);
  return { current: stage };
};

const shareOf = (stage: { current: HTMLDivElement }) =>
  renderHook(() => useFramedShare(stage, { width: 1920, height: 1080 }, true))
    .result.current;

describe("useFramedShare", () => {
  test("frames the whole stage when the canvas draws past its foot", () => {
    expect(shareOf(stageWith(1080, 1404, 324))).toBe(1);
  });

  test("frames only the part above the padding when the canvas fits the stage", () => {
    expect(shareOf(stageWith(1000, 1000, 250))).toBe(0.75);
  });
});
