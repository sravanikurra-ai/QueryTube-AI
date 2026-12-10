import { act, render, screen } from '@testing-library/react';
import App from './App';

jest.mock('./services/api', () => ({
  getHealthStatus: jest.fn().mockResolvedValue({ status: 'healthy' }),
  searchVideos: jest.fn(),
  searchVideosWithSummary: jest.fn(),
  summaryGenerationEnabled: false
}));

beforeEach(() => {
  window.history.pushState({}, '', '/');
});

test('renders the semantic search input', async () => {
  await act(async () => {
    render(<App />);
  });
  expect(screen.getByPlaceholderText('Describe a topic, question, or moment...')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'How do black holes work?' })).toBeInTheDocument();
});

test('keeps summary navigation and direct routes out of the public demo', async () => {
  window.history.pushState({}, '', '/summarize?video_id=t8txtQkhMcY');

  await act(async () => {
    render(<App />);
  });

  expect(screen.getByPlaceholderText('Describe a topic, question, or moment...')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Summarize' })).not.toBeInTheDocument();
  expect(screen.queryByText('AI Video Summarizer')).not.toBeInTheDocument();
});
