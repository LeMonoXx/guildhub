import {
  access,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import type { ModelAssetStore, WorldMapAssets } from "../application/ports.js";
import type { LookBakeDocument } from "../domain/look.js";
import { readLookProgress } from "./look-progress-file.js";

const FIXED_LOOK_MANIFEST_PATH = "looks/fixed/look.json";

export function makeFilesystemModelAssetStore(
  root: string | undefined,
): ModelAssetStore {
  return {
    currentBuild: async () => {
      if (root === undefined) return undefined;
      try {
        const raw = await readFile(path.join(root, "current.json"), "utf8");
        const parsed = JSON.parse(raw) as { build?: unknown };
        return typeof parsed.build === "string" && parsed.build.length > 0
          ? parsed.build
          : undefined;
      } catch {
        return undefined;
      }
    },
    publishBuild: async (build) => {
      if (root === undefined) return;
      const target = path.join(root, "current.json");
      const staged = `${target}.next`;
      await writeFile(
        staged,
        `${JSON.stringify({ build, fixedLook: FIXED_LOOK_MANIFEST_PATH }, null, 2)}\n`,
      );
      await rename(staged, target);
    },
    hasLook: async (lookHash) => {
      if (root === undefined) return false;
      try {
        await access(path.join(root, "looks", lookHash, "look.json"));
        return true;
      } catch {
        return false;
      }
    },
    bakeProgress: async (lookHash) =>
      root === undefined ? undefined : readLookProgress(root, lookHash),
    writeLookRequest: async (job) => {
      if (root === undefined) return;
      const directory = path.join(root, "looks", job.lookHash);
      await mkdir(directory, { recursive: true });
      await writeFile(
        path.join(directory, "look.request.json"),
        `${JSON.stringify(job, null, 2)}\n`,
      );
    },
  };
}

export function makeFilesystemWorldMapAssets(root: string): WorldMapAssets {
  return {
    hasWorldMap: async () => {
      try {
        await access(path.join(root, "maps", "v1", "atlas.json"));
        return true;
      } catch {
        return false;
      }
    },
  };
}

/** A directory under `builds/` that holds one game build's models. */
const BUILD_DIRECTORY = /^\d+\.\d+\.\d+\.\d+$/;

export interface RetiredBuilds {
  readonly removedBuilds: readonly string[];
  readonly removedLooks: number;
}

const emptyRetirement: RetiredBuilds = { removedBuilds: [], removedLooks: 0 };

/** The `build` or `clientBuild` a manifest records, when the file is readable. */
async function recordedBuild(file: string): Promise<string | undefined> {
  try {
    const parsed = JSON.parse(await readFile(file, "utf8")) as {
      build?: unknown;
      clientBuild?: unknown;
    };
    const value = parsed.build ?? parsed.clientBuild;
    return typeof value === "string" && BUILD_DIRECTORY.test(value)
      ? value
      : undefined;
  } catch {
    return undefined;
  }
}

const remember = (builds: Set<string>, build: string | undefined) => {
  if (build !== undefined) builds.add(build);
};

/**
 * Deletes game builds the site no longer shows. The published build stays, and
 * so does any build the fixed look, a boss manifest, or a look that is still
 * baking names. Look folders of a build that goes are removed with it.
 */
export async function retireOldBuilds(
  root: string | undefined,
): Promise<RetiredBuilds> {
  if (root === undefined) return emptyRetirement;
  const published = await readPublishedBuild(root);
  if (published === undefined) return emptyRetirement;

  const kept = new Set<string>([published]);
  const looksDir = path.join(root, "looks");
  const lookEntries = await readdir(looksDir, { withFileTypes: true }).catch(
    () => [],
  );
  for (const entry of lookEntries) {
    if (!entry.isDirectory()) continue;
    const directory = path.join(looksDir, entry.name);
    if (entry.name === "fixed" || entry.name.startsWith("boss-")) {
      remember(kept, await recordedBuild(path.join(directory, "look.json")));
      continue;
    }
    const manifest = path.join(directory, "look.json");
    if (!(await readable(manifest)))
      remember(
        kept,
        await recordedBuild(path.join(directory, "look.request.json")),
      );
  }
  await rememberBossBuilds(path.join(root, "bosses"), kept);

  const removedBuilds: string[] = [];
  const buildEntries = await readdir(path.join(root, "builds"), {
    withFileTypes: true,
  }).catch(() => []);
  for (const entry of buildEntries) {
    if (!entry.isDirectory() || !BUILD_DIRECTORY.test(entry.name)) continue;
    if (kept.has(entry.name)) continue;
    await rm(path.join(root, "builds", entry.name), {
      recursive: true,
      force: true,
    });
    removedBuilds.push(entry.name);
  }

  let removedLooks = 0;
  for (const entry of lookEntries) {
    if (
      !entry.isDirectory() ||
      entry.name === "fixed" ||
      entry.name.startsWith("boss-")
    )
      continue;
    const directory = path.join(looksDir, entry.name);
    const named = [
      await recordedBuild(path.join(directory, "look.json")),
      await recordedBuild(path.join(directory, "look.request.json")),
    ].filter((build) => build !== undefined);
    if (named.length === 0 || named.some((build) => kept.has(build))) continue;
    await rm(directory, { recursive: true, force: true });
    removedLooks += 1;
  }
  return { removedBuilds, removedLooks };
}

/** The build the fixed look was baked for, when that file exists. */
export function fixedLookBuild(
  root: string | undefined,
): Promise<string | undefined> {
  return root === undefined
    ? Promise.resolve(undefined)
    : recordedBuild(path.join(root, "looks", "fixed", "look.json"));
}

async function readPublishedBuild(root: string): Promise<string | undefined> {
  try {
    const parsed = JSON.parse(
      await readFile(path.join(root, "current.json"), "utf8"),
    ) as { build?: unknown };
    return typeof parsed.build === "string" &&
      BUILD_DIRECTORY.test(parsed.build)
      ? parsed.build
      : undefined;
  } catch {
    return undefined;
  }
}

const readable = async (file: string): Promise<boolean> => {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
};

async function rememberBossBuilds(
  directory: string,
  kept: Set<string>,
): Promise<void> {
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    () => [],
  );
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await rememberBossBuilds(full, kept);
      continue;
    }
    if (entry.isFile() && entry.name.endsWith(".json"))
      remember(kept, await recordedBuild(full));
  }
}

export function lookRequestPath(root: string, job: LookBakeDocument): string {
  return path.join(root, "looks", job.lookHash, "look.request.json");
}
