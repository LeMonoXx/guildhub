import { useEffect, useState, type RefObject } from "react";

/**
 * How much of the stage the camera frames: the canvas's content box, since its
 * padding is only drawn into. The canvas may reach past the stage.
 */
export function useFramedShare(
  stageRef: RefObject<HTMLDivElement | null>,
  size: { readonly width: number; readonly height: number },
  live: boolean,
): number {
  const [share, setShare] = useState(1);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const frame = stage.querySelector(".cinematic-stage");
    if (!(frame instanceof HTMLElement)) return;
    const style = getComputedStyle(frame);
    const framed =
      frame.clientHeight -
      (Number.parseFloat(style.paddingTop) || 0) -
      (Number.parseFloat(style.paddingBottom) || 0);
    const height = stage.clientHeight;
    if (height <= 0 || framed <= 0) return;
    setShare(Math.min(1, framed / height));
  }, [stageRef, size.width, size.height, live]);
  return share;
}
