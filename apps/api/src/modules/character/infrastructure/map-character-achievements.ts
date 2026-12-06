import type { AchievementRef } from "@guildhub/contracts";
import {
  int,
  isoFromMillis,
  list,
  name,
  optional,
  rec,
  str,
} from "../../../platform/blizzard/document.js";
import type { CharacterProfileData } from "../domain/profile.js";
import type { AchievementInfo } from "./battle-net-achievement-catalog.js";

const RECENT_LIMIT = 10;

export function mapAchievements(
  value: unknown,
  iconUrl: (iconId: number) => string,
  achievementInfo: ReadonlyMap<number, AchievementInfo> | undefined,
): CharacterProfileData["achievements"] {
  const achievements = rec(value);
  const describe = (id: number, label: string): AchievementRef => {
    const info = achievementInfo?.get(id);
    return {
      id,
      name: label,
      ...optional(
        "iconUrl",
        info?.iconId === undefined ? undefined : iconUrl(info.iconId),
      ),
      ...optional("details", info?.details),
    };
  };
  const entries = list(achievements.achievements).flatMap((entry) => {
    const record = rec(entry);
    const achievement = rec(record.achievement);
    const id = int(achievement.id);
    const label = str(achievement.name);
    if (id === undefined || !label) return [];
    const completed = rec(record.criteria).is_completed;
    return [
      {
        id,
        label,
        completed,
        at: isoFromMillis(record.completed_timestamp),
        accountWide: achievementInfo?.get(id)?.accountWide,
      },
    ];
  });
  // Forever stamps what anyone on the account earned onto every character of
  // it, and counts it in their totals and recent events. Only the
  // character's own criteria show whether it earned it, and an account-wide
  // achievement belongs to no single character. Without the catalog entry it
  // is unknown which kind it is, so it waits for a later fetch.
  const earned = entries
    .flatMap((entry) =>
      entry.at !== undefined &&
      entry.accountWide === false &&
      entry.completed !== false
        ? [{ ...describe(entry.id, entry.label), at: entry.at }]
        : [],
    )
    .sort((a, b) => b.at.localeCompare(a.at));
  return {
    total: earned.length,
    points: Math.max(0, int(achievements.total_points) ?? 0),
    recent: earned.slice(0, RECENT_LIMIT),
    categories: list(achievements.category_progress).flatMap((entry) => {
      const record = rec(entry);
      const label = name(record.category);
      if (!label) return [];
      return [
        {
          name: label,
          quantity: Math.max(0, int(record.quantity) ?? 0),
          points: Math.max(0, int(record.points) ?? 0),
        },
      ];
    }),
    inProgress: entries.flatMap((entry) =>
      entry.completed === true ||
      (entry.completed === undefined && entry.at !== undefined)
        ? []
        : [describe(entry.id, entry.label)],
    ),
  };
}
