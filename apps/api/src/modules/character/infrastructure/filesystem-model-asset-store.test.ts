import { access, mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  makeFilesystemModelAssetStore,
  retireOldBuilds,
} from "./filesystem-model-asset-store.js";

describe("filesystem model asset store", () => {
  it("reads the current build and look presence from the asset root", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "guildhub-assets-"));
    await writeFile(
      path.join(root, "current.json"),
      JSON.stringify({ build: "1.60.1.70938" }),
    );
    await mkdir(path.join(root, "looks", "abc"), { recursive: true });
    await writeFile(path.join(root, "looks", "abc", "look.json"), "{}");
    const store = makeFilesystemModelAssetStore(root);
    await store.writeLookRequest({
      lookHash: "abc",
      clientBuild: "1.60.1.70938",
      race: 1,
      sex: 0,
      classId: 1,
      customizations: [],
      items: [],
      equipmentOverrides: [],
      animationIds: [0],
    });
    await expect(store.currentBuild()).resolves.toBe("1.60.1.70938");
    await expect(store.hasLook("abc")).resolves.toBe(true);
    await expect(store.hasLook("missing")).resolves.toBe(false);
  });

  it("removes game builds the published looks no longer name", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "guildhub-assets-"));
    await writeFile(
      path.join(root, "current.json"),
      JSON.stringify({ build: "1.60.1.71309" }),
    );
    await writeBuild(root, "1.60.1.70938");
    await writeBuild(root, "1.60.1.71309");
    await writeBuild(root, "1.60.1.71346");
    await writeLook(root, "live", "1.60.1.71309");
    await writeLook(root, "old", "1.60.1.70938");
    await writeLook(root, "fixed", "1.60.1.71309");
    await writeLook(root, "boss-1", "1.60.1.71309");
    await writeBuild(root, "1.60.1.71037");
    await mkdir(path.join(root, "bosses", "v1"), { recursive: true });
    await writeFile(
      path.join(root, "bosses", "v1", "1.json"),
      JSON.stringify({ build: "1.60.1.71037" }),
    );
    await mkdir(path.join(root, "looks", "baking"), { recursive: true });
    await writeFile(
      path.join(root, "looks", "baking", "look.request.json"),
      JSON.stringify({ clientBuild: "1.60.1.71346" }),
    );

    const retired = await retireOldBuilds(root);

    expect(retired.removedBuilds).toEqual(["1.60.1.70938"]);
    expect(retired.removedLooks).toBe(1);
    await expect(present(root, "builds", "1.60.1.71309")).resolves.toBe(true);
    await expect(present(root, "builds", "1.60.1.71346")).resolves.toBe(true);
    await expect(present(root, "builds", "1.60.1.71037")).resolves.toBe(true);
    await expect(present(root, "builds", "1.60.1.70938")).resolves.toBe(false);
    await expect(present(root, "looks", "old")).resolves.toBe(false);
    await expect(present(root, "looks", "boss-1")).resolves.toBe(true);
    await expect(present(root, "looks", "live")).resolves.toBe(true);
  });

  it("removes nothing while the site has no published build", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "guildhub-assets-"));
    await writeBuild(root, "1.60.1.70938");
    await expect(retireOldBuilds(root)).resolves.toEqual({
      removedBuilds: [],
      removedLooks: 0,
    });
    await expect(retireOldBuilds(undefined)).resolves.toEqual({
      removedBuilds: [],
      removedLooks: 0,
    });
    await expect(present(root, "builds", "1.60.1.70938")).resolves.toBe(true);
  });

  it("treats a missing asset root as empty", async () => {
    const store = makeFilesystemModelAssetStore(undefined);
    await expect(store.currentBuild()).resolves.toBeUndefined();
    await expect(store.hasLook("abc")).resolves.toBe(false);
    await expect(
      store.writeLookRequest({
        lookHash: "abc",
        clientBuild: "wowf",
        race: 1,
        sex: 0,
        classId: 1,
        customizations: [],
        items: [],
        equipmentOverrides: [],
        animationIds: [],
      }),
    ).resolves.toBeUndefined();
  });
});

const writeBuild = (root: string, build: string) =>
  mkdir(path.join(root, "builds", build), { recursive: true });

const writeLook = (root: string, hash: string, build: string) => {
  const directory = path.join(root, "looks", hash);
  return mkdir(directory, { recursive: true }).then(() =>
    writeFile(
      path.join(directory, "look.json"),
      JSON.stringify({
        build,
        body: { path: `builds/${build}/v1/models/1.glb` },
      }),
    ),
  );
};

const present = async (root: string, ...parts: string[]) => {
  try {
    await access(path.join(root, ...parts));
    return true;
  } catch {
    return false;
  }
};
