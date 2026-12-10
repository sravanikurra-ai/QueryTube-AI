import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Box,
  Typography,
  TextField,
  MenuItem,
  Pagination,
  CircularProgress,
  Alert,
  Chip
} from '@mui/material';
import {
  GridView,
  ViewList
} from '@mui/icons-material';
import VideoCard from '../components/Video/VideoCard';
import EmptyState from '../components/Common/EmptyState';
import { listVideos } from '../services/api';
import { getLikedVideos, toggleLikeVideo, addWatchHistory } from '../utils/storage';

const VideosPage = () => {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalVideos, setTotalVideos] = useState(0);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [filters, setFilters] = useState({
    sortBy: 'date',
    limit: 12
  });
  const [likedVideos, setLikedVideos] = useState(getLikedVideos());

  useEffect(() => {
    loadVideos();
  }, [page, filters]);

  const loadVideos = async () => {
    setLoading(true);
    try {
      const offset = (page - 1) * filters.limit;
      const response = await listVideos(filters.limit, offset);
      
      setVideos(response.videos);
      setTotalVideos(response.total_videos);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load videos');
      console.error('Load videos error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSummarize = (videoId) => {
    console.log('Summarize video:', videoId);
    window.location.href = `/summarize?video_id=${videoId}`;
  };

  const handleOpenVideo = (videoId) => {
    const video = videos.find((item) => item.video_id === videoId);
    if (video) {
      addWatchHistory(video);
    }
    window.open(`https://youtube.com/watch?v=${videoId}`, '_blank');
  };

  const handleToggleLike = (video) => {
    const updated = toggleLikeVideo(video);
    setLikedVideos(updated);
  };

  const totalPages = Math.ceil(totalVideos / filters.limit);

  if (loading && videos.length === 0) {
    return (
      <Container sx={{ py: 10, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 3, mt: 8 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ mb: 1 }}>
            All Videos
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Browse through {totalVideos} indexed YouTube videos
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          {/* View Toggle */}
          <Box sx={{ display: 'flex', border: '1px solid rgba(151, 170, 200, 0.18)', borderRadius: 2, p: 0.4, gap: 0.5 }}>
            <Chip
              icon={<GridView />}
              label="Grid"
              onClick={() => setViewMode('grid')}
              sx={{
                borderRadius: 1,
                backgroundColor: viewMode === 'grid' ? 'primary.main' : 'transparent',
                color: viewMode === 'grid' ? '#071411' : 'inherit'
              }}
            />
            <Chip
              icon={<ViewList />}
              label="List"
              onClick={() => setViewMode('list')}
              sx={{
                borderRadius: 1,
                backgroundColor: viewMode === 'list' ? 'primary.main' : 'transparent',
                color: viewMode === 'list' ? '#071411' : 'inherit'
              }}
            />
          </Box>

          {/* Filters */}
          <TextField
            select
            size="small"
            label="Sort by"
            value={filters.sortBy}
            onChange={(e) => setFilters({...filters, sortBy: e.target.value})}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="date">Date Added</MenuItem>
            <MenuItem value="views">Views</MenuItem>
            <MenuItem value="title">Title</MenuItem>
            <MenuItem value="channel">Channel</MenuItem>
          </TextField>

          <TextField
            select
            size="small"
            label="Show"
            value={filters.limit}
            onChange={(e) => setFilters({...filters, limit: parseInt(e.target.value)})}
            sx={{ minWidth: 120 }}
          >
            <MenuItem value={12}>12 per page</MenuItem>
            <MenuItem value={24}>24 per page</MenuItem>
            <MenuItem value={48}>48 per page</MenuItem>
          </TextField>
        </Box>
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Videos Grid/List */}
      {videos.length > 0 ? (
        <>
          <Grid container spacing={3}>
            {videos.map((video) => (
              <Grid 
                item 
                key={video.video_id} 
                xs={viewMode === 'grid' ? 12 : 12}
                sm={viewMode === 'grid' ? 6 : 12}
                md={viewMode === 'grid' ? 4 : 12}
                lg={viewMode === 'grid' ? 3 : 12}
              >
                <VideoCard
                  video={video}
                  onSummarize={handleSummarize}
                  onOpenVideo={handleOpenVideo}
                  onLike={handleToggleLike}
                  liked={likedVideos.some((item) => item.video_id === video.video_id)}
                  compact={viewMode === 'list'}
                />
              </Grid>
            ))}
          </Grid>

          {/* Pagination */}
          {totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
              <Pagination 
                count={totalPages} 
                page={page}
                onChange={(e, value) => setPage(value)}
                color="primary"
                sx={{
                  '& .MuiPaginationItem-root': {
                    color: 'white'
                  }
                }}
              />
            </Box>
          )}
        </>
      ) : (
        <EmptyState
          title="No Videos Found"
          description="No videos are currently indexed in the database."
          icon="youtube"
        />
      )}
    </Container>
  );
};

export default VideosPage;