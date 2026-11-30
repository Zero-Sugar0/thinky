/** Eve addresses the sandbox as /workspace. This maps those paths onto the real root a backend found. */
export const VIRTUAL_ROOT = "/workspace";

export interface WorkspacePaths {
  real: (path: string) => string;
  command: (command: string) => string;
  virtual: (realPath: string) => string;
}

export function buildWorkspacePaths(root: string, home: string): WorkspacePaths {
  const real = (path: string): string => {
    if (path === "$HOME" || path.startsWith("$HOME/")) return home + path.slice("$HOME".length);
    if (path === VIRTUAL_ROOT || path.startsWith(`${VIRTUAL_ROOT}/`)) {
      return root + path.slice(VIRTUAL_ROOT.length);
    }
    if (path.startsWith("/")) return path;
    return `${root}/${path}`;
  };

  // Rewrites /workspace inside a shell command, but only where it is a whole path segment.
  const command = (text: string): string => {
    if (root === VIRTUAL_ROOT) return text;
    return text.replace(/(^|[\s'"=(;&|])\/workspace(?=\/|\s|$|['")`;&|])/g, (_, lead: string) => `${lead}${root}`);
  };

  const virtual = (realPath: string): string => {
    if (root !== VIRTUAL_ROOT && (realPath === root || realPath.startsWith(`${root}/`))) {
      return VIRTUAL_ROOT + realPath.slice(root.length);
    }
    return realPath;
  };

  return { real, command, virtual };
}
