import { act, render, screen } from '@testing-library/react';
import App from './App';

jest.mock('./services/api', () => ({
  getHealthStatus: jest.fn().mockResolvedValue({ status: 'healthy' }),
  searchVideos: jest.fn(),
  searchVideosWithSummary: jest.fn()
}));

test('renders the semantic search input', async () => {
  await act(async () => {
    render(<App />);
  });
  expect(screen.getByPlaceholderText('Describe a topic, question, or moment...')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'How do black holes work?' })).toBeInTheDocument();
});
