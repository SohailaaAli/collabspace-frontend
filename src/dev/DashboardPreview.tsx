import avatar from '@/assets/preview-avatar.png';
import { DashboardView } from '@/features/dashboard/DashboardView';
import type { DashboardViewModel } from '@/features/dashboard/model';

const people = [
  'Morgan Lee',
  'Ariel Park',
  'Jordan Hill',
  'Sam Patel',
  'Kit Diaz',
  'Avery Chen',
].map((name, i) => ({ name, avatarSrc: i === 0 ? avatar : undefined }));

export const dashboardExample: DashboardViewModel = {
  pending: { count: 32, total: 94, change: 9 },
  inProgress: { count: 40, total: 94, change: 12 },
  completed: { count: 22, total: 94, change: 16 },
  completionRate: { percent: 33, change: 22 },
  series: [
    {
      project: 'All Projects',
      period: 'This Year',
      points: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map((label, i) => ({
        label,
        value: [11000, 14000, 20000, 10000, 13000, 19000][i],
      })),
    },
    {
      project: 'Alpha',
      period: 'This Year',
      points: [
        { label: 'Jan', value: 8 },
        { label: 'Feb', value: 13 },
        { label: 'Mar', value: 11 },
      ],
    },
  ],
  projects: [
    { name: 'Alpha', completed: 100, total: 140 },
    { name: 'SepetGo', completed: 52, total: 120 },
  ],
  files: [
    {
      name: 'UX_Research_Summary.pdf',
      byline: 'By Morgan Lee • 13:00',
      kind: 'pdf',
    },
    {
      name: 'Dashboard_Layout_React.jsx',
      byline: 'By Sam Patel • 14:06',
      kind: 'code',
    },
    {
      name: 'Database_Schema_v2.sql',
      byline: 'By Avery Chen • 13:00',
      kind: 'sql',
    },
  ],
  tasks: [
    {
      name: 'Create Wireframes',
      due: 'due today',
      priority: 'High',
      percent: 82,
    },
    {
      name: 'User Research',
      due: 'due Dec 18',
      priority: 'Medium',
      percent: 52,
    },
    {
      name: 'Design System Updates',
      due: 'due Dec 20',
      priority: 'Low',
      percent: 42,
    },
  ],
  teams: [
    {
      name: 'UI/UX',
      members: people.map((person, i) => ({
        ...person,
        leader: i === 0,
        completed: [12, 10, 4, 11, 12, 6][i],
        total: [14, 16, 12, 16, 14, 12][i],
      })),
    },
    {
      name: 'Engineering',
      members: [{ ...people[3], completed: 8, total: 10 }],
    },
  ],
  meetings: [
    {
      name: 'Design Review',
      date: 'Today',
      time: '14:00 - 15:00',
      attendees: people.slice(0, 3),
      more: 3,
    },
    {
      name: 'Sprint Planning Meeting',
      date: 'Dec 12',
      time: '13:00 - 13:30',
      attendees: people.slice(2, 5),
      more: 4,
    },
    {
      name: 'UX Feedback Session',
      date: 'Dec 18',
      time: '14:00 - 15:00',
      attendees: people.slice(3),
      more: 5,
    },
  ],
};

export default function DashboardPreview() {
  return (
    <>
      <p className="sr-only">Synthetic dashboard preview</p>
      <DashboardView state={{ kind: 'ready', data: dashboardExample }} />
    </>
  );
}
