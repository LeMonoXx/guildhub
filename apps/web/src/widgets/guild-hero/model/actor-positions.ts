import type { CinematicFrame, FrameDecorator } from "../../../shared/cinematic";
import type { Pose } from "./stage-view";

/** Ground moves smaller than this do not move a hover target. */
const settledWithin = 0.005;

const isPositioned = (value: unknown): value is { readonly position: Pose } =>
  typeof value === "object" &&
  value !== null &&
  "position" in value &&
  typeof value.position === "object";

const moved = (from: Pose | undefined, to: Pose) =>
  from === undefined ||
  Math.hypot(to.x - from.x, to.z - from.z) >= settledWithin;

/**
 * Watches the finished frame and keeps where each actor is actually drawn,
 * so hover targets follow walks and idle steps instead of the plan's goal.
 * It never changes the frame; put it after everything that moves actors.
 */
export class ActorPositions implements FrameDecorator {
  private positions: ReadonlyMap<string, Pose> = new Map();
  private readonly listeners = new Set<() => void>();

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly snapshot = (): ReadonlyMap<string, Pose> => this.positions;

  decorate(frame: CinematicFrame): CinematicFrame {
    let next: Map<string, Pose> | undefined;
    for (const command of frame.commands) {
      if (command.kind !== "transform" || !isPositioned(command.value))
        continue;
      const position = command.value.position;
      if (!moved(this.positions.get(command.target), position)) continue;
      next ??= new Map(this.positions);
      next.set(command.target, position);
    }
    if (next) {
      this.positions = next;
      for (const listener of this.listeners) listener();
    }
    return frame;
  }
}
