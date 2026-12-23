// Bun equivalents of the staged pnpm install used by build-desktop-artifact.ts.
// Bun ignores pnpm-workspace.yaml, so its settings move into package.json and CLI flags.

export interface BunStageInput {
  readonly platform: "mac" | "linux" | "win";
  readonly arch: string;
  readonly allowBuilds?: Record<string, boolean> | undefined;
  readonly patchedDependencies?: Record<string, string> | undefined;
  readonly overrides?: Record<string, unknown> | undefined;
}

export function usesBun(packageManager: string): boolean {
  return packageManager.startsWith("bun@");
}

export function createBunStageManifestFields(input: BunStageInput) {
  // Bun only supports flat overrides: no "parent>child" or "name@range" selectors, no "-".
  const overrides = Object.fromEntries(
    Object.entries(input.overrides ?? {}).filter(
      ([key, value]) => value !== "-" && !key.includes(">") && key.lastIndexOf("@") <= 0,
    ),
  );
  return {
    overrides,
    patchedDependencies: input.patchedDependencies ?? {},
    trustedDependencies: Object.entries(input.allowBuilds ?? {})
      .filter(([, allowed]) => allowed)
      .map(([name]) => name.replace(/@file:.*$/, "")),
  };
}

export function createBunStageInstallArgs(input: BunStageInput): ReadonlyArray<string> {
  const os = input.platform === "mac" ? "darwin" : input.platform === "win" ? "win32" : "linux";
  const cpus = input.arch === "universal" ? ["arm64", "x64"] : [input.arch];
  return [
    "install",
    "--production",
    // electron-builder and server.asar need physical packages, not symlinks into a store.
    "--linker",
    "hoisted",
    `--os=${os}`,
    ...cpus.map((cpu) => `--cpu=${cpu}`),
  ];
}

/** Packages pnpm drops through "parent>child": "-" overrides, which Bun still installs. */
export function resolveBunExcludedPackages(
  overrides: Record<string, unknown> | undefined,
  dependencies: Record<string, unknown>,
): ReadonlyArray<string> {
  return Object.entries(overrides ?? {})
    .filter(([key, value]) => value === "-" && key.includes(">"))
    .map(([key]) => key.slice(key.lastIndexOf(">") + 1))
    .filter((name) => !Object.hasOwn(dependencies, name));
}
