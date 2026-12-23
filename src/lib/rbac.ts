export type AdminRole = "super_admin" | "editor" | "author" | "viewer";
export type AdminAction = "read" | "create" | "update" | "delete" | "publish";

const AUTHOR_RESOURCES = new Set([
  "news_items",
  "columns",
  "books",
  "journal_issues",
  "events",
  "media_assets",
  "videos",
]);

export function hasPermission(
  role: string,
  resource: string,
  action: AdminAction
): boolean {
  const r = role as AdminRole;
  if (r === "super_admin") return true;

  if (r === "editor") {
    if (resource === "admin_users") return action === "read";
    if (resource === "audit_logs") return action === "read";
    return true;
  }

  if (r === "author") {
    if (action === "read") {
      return resource !== "admin_users" && resource !== "audit_logs";
    }
    if (action === "publish" || action === "delete") return false;
    return AUTHOR_RESOURCES.has(resource);
  }

  if (r === "viewer") {
    if (resource === "admin_users") return false;
    return action === "read";
  }

  return false;
}

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: "Super Admin",
  editor: "Editor",
  author: "Author",
  viewer: "Viewer",
};
