import { describe, expect, test } from "vitest";
import type { CinematicFrame } from "../../../shared/cinematic";
import { ActorPositions } from "./actor-positions";

const frameWith = (
  positions: Record<string, { x: number; z: number }>,
): CinematicFrame =>
  ({
    timeMs: 0,
    elapsedMs: 0,
    iteration: 0,
    atEnd: false,
    phase: { id: "hold" },
    audioCues: [],
    commands: Object.entries(positions).map(([target, { x, z }]) => ({
      kind: "transform",
      target,
      value: { position: { x, y: 0, z }, rotation: {}, scale: {} },
    })),
  }) as unknown as CinematicFrame;

describe("ActorPositions", () => {
  test("keeps where each actor is drawn and leaves the frame alone", () => {
    const positions = new ActorPositions();
    const frame = frameWith({ ann: { x: 1, z: 0 }, bo: { x: -1, z: 0.5 } });
    expect(positions.decorate(frame)).toBe(frame);
    expect(positions.snapshot().get("bo")).toEqual({ x: -1, y: 0, z: 0.5 });
  });

  test("tells listeners about a walk but not about a frame that stands still", () => {
    const positions = new ActorPositions();
    let heard = 0;
    positions.subscribe(() => {
      heard += 1;
    });
    positions.decorate(frameWith({ ann: { x: 0, z: 0 } }));
    const settled = positions.snapshot();
    positions.decorate(frameWith({ ann: { x: 0.001, z: 0 } }));
    expect(positions.snapshot()).toBe(settled);
    positions.decorate(frameWith({ ann: { x: 0.4, z: 1 } }));
    expect(heard).toBe(2);
    expect(positions.snapshot().get("ann")).toEqual({ x: 0.4, y: 0, z: 1 });
  });
});
