import React, { useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Grid,
  Box,
  Button,
  Paper
} from '@mui/material';
import { ThumbUpOffAlt } from '@mui/icons-material';
import VideoCard from '../components/Video/VideoCard';
import EmptyState from '../components/Common/EmptyState';
import { getLikedVideos, toggleLikeVideo } from '../utils/storage';

const LikedVideosPage = () => {
  const [likedVideos, setLikedVideos] = useState([]);

  useEffect(() => {
    setLikedVideos(getLikedVideos());
  }, []);

  const handleToggleLike = (video) => {
    const updated = toggleLikeVideo(video);
    setLikedVideos(updated);
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3, mt: 8 }}>
      <Typography variant="h4" sx={{ mb: 2 }}>
        Liked Videos
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Keep track of the videos you liked for later viewing.
      </Typography>

      {likedVideos.length === 0 ? (
        <EmptyState
          title="No liked videos yet"
          description="Tap the like button on a video card to save it here."
          icon="thumb_up"
        />
      ) : (
        <Grid container spacing={3}>
          {likedVideos.map((video) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={video.video_id}>
              <VideoCard
                video={video}
                onSummarize={() => null}
                onOpenVideo={() => window.open(`https://youtube.com/watch?v=${video.video_id}`, '_blank')}
                liked={true}
                onLike={handleToggleLike}
              />
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
};

export default LikedVideosPage;
