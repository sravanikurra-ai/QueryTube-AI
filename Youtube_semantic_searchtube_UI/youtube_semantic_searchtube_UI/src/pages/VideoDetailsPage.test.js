import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { getVideoById } from '../services/api';
import VideoDetailsPage from './VideoDetailsPage';

jest.mock('../services/api', () => ({
  getVideoById: jest.fn(),
  summarizeVideo: jest.fn(),
  summaryGenerationEnabled: false
}));

jest.mock('../utils/storage', () => ({
  addWatchHistory: jest.fn(),
  isVideoLiked: jest.fn(() => false),
  toggleLikeVideo: jest.fn()
}));

test('formats ISO 8601 video duration on the details page', async () => {
  getVideoById.mockResolvedValue({
    metadata: {
      title: 'Example video',
      duration: 'PT10M20S'
    }
  });

  render(
    <MemoryRouter initialEntries={['/videos/ktNmhMI2LUI']}>
      <Routes>
        <Route path="/videos/:videoId" element={<VideoDetailsPage />} />
      </Routes>
    </MemoryRouter>
  );

  expect(await screen.findByText('Duration: 10:20')).toBeInTheDocument();
});
