export const OWNER_GITHUB_ID = 76664052;
export const OWNER_GITHUB_LOGIN = "23grach";
export const OWNER_DISPLAY_NAME = "Pavel Grachev";

export type GitHubUser = {
  id: number;
  login: string;
};

export function parseGitHubUser(value: unknown): GitHubUser | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (typeof record.id !== "number" || typeof record.login !== "string") {
    return null;
  }
  return { id: record.id, login: record.login };
}

export function isOwnerGitHubUser(user: GitHubUser): boolean {
  return user.id === OWNER_GITHUB_ID && user.login === OWNER_GITHUB_LOGIN;
}
