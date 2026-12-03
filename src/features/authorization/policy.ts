export const systemRoles = [
  'Administrator',
  'Project Manager',
  'Team Member',
] as const;

export type SystemRole = (typeof systemRoles)[number];

const policies = {
  viewMemberProductivity: ['Administrator', 'Project Manager'],
  // The supplied authenticated aggregate capture covers the Project Manager role.
  viewAggregateReports: ['Project Manager'],
  manageUsers: ['Administrator'],
  createProject: ['Administrator', 'Project Manager'],
  createTeam: ['Administrator', 'Project Manager'],
} as const satisfies Record<string, readonly SystemRole[]>;

export type Permission = keyof typeof policies;

export function canAccess(
  permission: Permission,
  roles: readonly unknown[] = [],
) {
  return policies[permission].some((role) => roles.includes(role));
}
