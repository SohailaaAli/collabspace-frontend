import type { TranslationKey } from './locale';

const roles = [
  'Team Lead',
  'Tech Lead',
  'Product Owner',
  'Scrum Master',
  'Backend Developer',
  'Frontend Developer',
  'Mobile Developer',
  'Full-Stack Developer',
  'UI/UX Designer',
  'QA Engineer',
  'DevOps Engineer',
  'Data Engineer',
  'AI/ML Engineer',
  'Security Engineer',
  'Business Analyst',
  'Support Engineer',
  'Mentor',
  'Intern',
  'Member',
] as const satisfies readonly TranslationKey[];

export function teamRoleLabel(
  t: (key: TranslationKey) => string,
  role: string,
) {
  const key = roles.find((value) => value === role);
  return key === undefined ? role : t(key);
}
