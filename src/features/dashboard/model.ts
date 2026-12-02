import type { LiveDashboard } from './api';

// UI model only. These fields are not the backend response contract.
export type Summary = { count: number; total: number; change: number };
export type ChartSeries = {
  project: string;
  period: string;
  points: readonly {
    label: string;
    value: number;
    future?: boolean;
    detail?: string;
    year?: number;
  }[];
};
export type DashboardViewModel = {
  pending: Summary;
  inProgress: Summary;
  completed: Summary;
  completionRate: { percent: number; change: number };
  series: readonly ChartSeries[];
  projects: readonly { name: string; completed: number; total: number }[];
  files: readonly {
    name: string;
    byline: string;
  }[];
  tasks: readonly {
    name: string;
    due: string;
    priority: 'High' | 'Medium' | 'Low';
    percent: number;
  }[];
  teams: readonly {
    name: string;
    members: readonly {
      name: string;
      completed: number;
      total: number;
      leader?: boolean;
      avatarSrc?: string;
    }[];
  }[];
  meetings: readonly {
    name: string;
    date: string;
    time: string;
    attendees: readonly { name: string; avatarSrc?: string }[];
    more?: number;
  }[];
};

export type DashboardState =
  | { kind: 'loading' | 'empty' | 'unmapped' | 'error' | 'forbidden' }
  | { kind: 'live'; data: LiveDashboard }
  | { kind: 'ready'; data: DashboardViewModel };
