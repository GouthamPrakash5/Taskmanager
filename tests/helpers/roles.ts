/** System role slug used in tests (matches UserRole.TEAM_MEMBER). */
export const TEAM_MEMBER_ROLE_SLUG = 'team_member';

export interface RoleRef {
  id: string;
  slug: string;
}

/** Resolve role from list; accepts legacy test alias `member` → `team_member`. */
export function findRoleBySlug(roles: RoleRef[], slug: string): RoleRef {
  const normalized = slug === 'member' ? TEAM_MEMBER_ROLE_SLUG : slug;
  const role = roles.find((r) => r.slug === normalized);
  if (!role) {
    throw new Error(`Role not found: ${slug} (normalized: ${normalized}). Available: ${roles.map((r) => r.slug).join(', ')}`);
  }
  return role;
}
