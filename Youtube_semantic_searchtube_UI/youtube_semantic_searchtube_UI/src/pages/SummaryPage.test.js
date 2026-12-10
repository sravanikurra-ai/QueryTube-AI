import { render, screen } from '@testing-library/react';
import SummaryPage from './SummaryPage';

jest.mock('../services/api', () => ({
  summarizeVideo: jest.fn(),
  summaryGenerationEnabled: false,
  testSummary: jest.fn()
}));

test('renders no summary controls when the feature is disabled', () => {
  render(<SummaryPage />);

  expect(screen.queryByText('AI Video Summarizer')).not.toBeInTheDocument();
  expect(screen.queryByRole('textbox', { name: 'YouTube Video ID' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Generate Summary' })).not.toBeInTheDocument();
});
