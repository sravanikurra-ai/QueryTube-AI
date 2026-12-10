import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  CardMedia,
  Chip,
  CircularProgress,
  Alert,
  Button
} from '@mui/material';
import { getVideoById, summarizeVideo, summaryGenerationEnabled } from '../services/api';
import { addWatchHistory, isVideoLiked, toggleLikeVideo } from '../utils/storage';
import { formatDuration } from '../utils/formatters';

const VideoDetailsPage = () => {
  const { videoId } = useParams();
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summary, setSummary] = useState(null);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    const loadVideo = async () => {
      setLoading(true);
      try {
        const response = await getVideoById(videoId, false);
        setVideo(response.metadata ? { video_id: videoId, ...response.metadata } : null);
        setLiked(isVideoLiked(videoId));
        if (response.metadata) {
          addWatchHistory({ video_id: videoId, ...response.metadata });
        }
      } catch (err) {
        console.error(err);
        setError(err.response?.data?.detail || 'Failed to load video');
      } finally {
        setLoading(false);
      }
    };

    if (videoId) loadVideo();
  }, [videoId]);

  const handleSummarize = async () => {
    if (!videoId) return;
    try {
      const result = await summarizeVideo(videoId, true, false);
      setSummary(result.summary || 'No summary available');
    } catch (err) {
      setError('Failed to generate summary');
    }
  };

  const handleToggleLike = () => {
    if (!video) return;
    const updated = toggleLikeVideo(video);
    setLiked(updated.some((item) => item.video_id === videoId));
  };

  if (loading) {
    return (
      <Container sx={{ py: 10, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (error) {
    return (
      <Container sx={{ py: 3, mt: 8 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  if (!video) {
    return (
      <Container sx={{ py: 3, mt: 8 }}>
        <Alert severity="warning">Video not found.</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 3, mt: 8 }}>
      <Card sx={{ bgcolor: 'background.paper' }}>
        <CardMedia
          component="img"
          height="320"
          image={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
          alt={video.title}
        />
        <CardContent>
          <Typography variant="h4" sx={{ mb: 2 }}>
            {video.title}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {video.channel || 'Unknown Channel'}
          </Typography>

          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 3 }}>
            <Chip label={`Views: ${video.view_count?.toLocaleString() || 0}`} />
            <Chip label={`Duration: ${formatDuration(video.duration)}`} />
            <Chip label={`Published: ${video.published_at || 'Unknown'}`} />
          </Box>

          {!summaryGenerationEnabled && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Summary generation is disabled in this public demo because its index does not contain transcripts.
            </Alert>
          )}

          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            {summaryGenerationEnabled && (
              <Button variant="contained" onClick={handleSummarize}>
                Generate Summary
              </Button>
            )}
            <Button
              variant={liked ? 'contained' : 'outlined'}
              color={liked ? 'secondary' : 'primary'}
              onClick={handleToggleLike}
            >
              {liked ? 'Unlike' : 'Like'}
            </Button>
            <Button
              variant="outlined"
              onClick={() => window.open(`https://youtube.com/watch?v=${videoId}`, '_blank')}
            >
              Open on YouTube
            </Button>
          </Box>

          {summary && (
            <Box sx={{ mt: 4 }}>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Summary
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {summary}
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>
    </Container>
  );
};

export default VideoDetailsPage;
