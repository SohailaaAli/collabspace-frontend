import { describe, expect, it } from 'vitest';
import { decodeDashboard } from './api';

describe('dashboard response boundary', () => {
  it('preserves valid zeroes and nullable sections beside malformed data', () => {
    expect(
      decodeDashboard({
        success: true,
        data: {
          overview: {
            projects: '0',
            tasks: 0,
            meetings: null,
            teams: { unknown: 1 },
          },
          active_projects: { items: [], pagination: null },
          teams: { items: null },
          upcoming_meetings: null,
          recent_files: { items: 'invalid' },
          project_overview: null,
        },
      }),
    ).toEqual({
      kind: 'live',
      data: {
        overview: { projects: 0, tasks: 0, meetings: null },
        active_projects: { items: [], pagination: null },
        teams: { items: null },
        upcoming_meetings: null,
        project_overview: null,
      },
    });
  });
  it('distinguishes an explicit empty or rejected response from an unsupported one', () => {
    expect(decodeDashboard({ success: true, data: null })).toEqual({
      kind: 'empty',
    });
    expect(decodeDashboard({ success: true })).toEqual({ kind: 'unmapped' });
    expect(() =>
      decodeDashboard({ success: false, message: 'synthetic failure' }),
    ).toThrow();
  });
});
