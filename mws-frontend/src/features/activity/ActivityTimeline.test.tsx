import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ActivityTimeline } from '@/features/activity/ActivityTimeline';
import { sampleActivities } from '@/test/fixtures';
import { renderWithProviders } from '@/test/testUtils';

describe('ActivityTimeline', () => {
  it('displays creation, assignment, priority change, and status change events with actors, values, and notes', () => {
    renderWithProviders(
      <ActivityTimeline
        activities={sampleActivities}
        isLoading={false}
        isError={false}
        error={null}
      />
    );

    expect(screen.getByText('Activity History')).toBeInTheDocument();
    expect(screen.getByText('4 events')).toBeInTheDocument();

    expect(screen.getByText('Ticket Created')).toBeInTheDocument();
    expect(screen.getByText('Agent Assigned')).toBeInTheDocument();
    expect(screen.getByText('Priority Updated')).toBeInTheDocument();
    expect(screen.getByText('Status Updated')).toBeInTheDocument();

    // Actors
    expect(screen.getByText('Amy Patel')).toBeInTheDocument();
    expect(screen.getAllByText('Alice Morgan').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Arthur Chen')).toBeInTheDocument();

    // Before/after values and audit details
    expect(screen.getByText(/Assigned to: Arthur Chen/i)).toBeInTheDocument();
    expect(screen.getByText('Primary network engineer')).toBeInTheDocument();
    expect(screen.getByText('Escalated to P1 SLA')).toBeInTheDocument();
    expect(screen.getByText('Captured VPN gateway logs')).toBeInTheDocument();
    expect(screen.getByText('Assigned')).toBeInTheDocument();
    expect(screen.getByText('In Progress')).toBeInTheDocument();
  });
});
