import { render, screen } from '@testing-library/react';
import SummaryPage from './SummaryPage';

jest.mock('../services/api', () => ({
  summarizeVideo: jest.fn(),
  summaryGenerationEnabled: false,
  testSummary: jest.fn()
}));

test('explains why summary generation is unavailable in the public demo', () => {
  render(<SummaryPage />);

  expect(screen.getByText(/summary generation is disabled in this public demo/i)).toBeInTheDocument();
  expect(screen.queryByRole('textbox', { name: 'YouTube Video ID' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Generate Summary' })).not.toBeInTheDocument();
});
