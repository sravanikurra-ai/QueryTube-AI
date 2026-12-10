import { fireEvent, render, screen } from '@testing-library/react';
import VideoCard from './VideoCard';

jest.mock('../../services/api', () => ({
  summaryGenerationEnabled: false
}));

test('plays an inline YouTube preview and hides summaries without transcripts', () => {
  const video = {
    video_id: 'abc123XYZ',
    title: 'Example video',
    channel: 'Example channel',
    has_transcript: false
  };

  render(<VideoCard video={video} onSummarize={jest.fn()} />);

  expect(
    screen.queryByRole('button', { name: /summarize video/i })
  ).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /preview example video here/i }));

  expect(screen.getByTitle('Example video')).toHaveAttribute(
    'src',
    'https://www.youtube-nocookie.com/embed/abc123XYZ?autoplay=1'
  );
});

test('hides the summarize action in the public demo even when transcript metadata is present', () => {
  render(
    <VideoCard
      video={{ video_id: 'abc123XYZ', title: 'Example video', has_transcript: true }}
      onSummarize={jest.fn()}
    />
  );

  expect(screen.queryByRole('button', { name: /summarize video/i })).not.toBeInTheDocument();
});
