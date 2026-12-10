import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Box,
  Typography,
  Chip,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
  Button,
  Pagination
} from '@mui/material';
import {
  Refresh
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import SearchBar from '../components/Search/SearchBar';
import VideoCard from '../components/Video/VideoCard';
import EmptyState from '../components/Common/EmptyState';
import { searchVideos, searchVideosWithSummary, getHealthStatus } from '../services/api';
import {
  getRecentSearches,
  saveRecentSearches,
  addWatchHistory,
  getLikedVideos,
  toggleLikeVideo,
  isVideoLiked
} from '../utils/storage';

const SearchPage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [recentSearches, setRecentSearches] = useState(getRecentSearches());
  const [likedVideos, setLikedVideos] = useState(getLikedVideos());
  const [apiStatus, setApiStatus] = useState(null);
  const [apiLoading, setApiLoading] = useState(true);
  const [filters, setFilters] = useState({
    channel: '',
    sortBy: 'relevance',
    includeSummary: false,
    resultsCount: 5
  });

  const channelOptions = [
    'BRIGHT SIDE',
    'Kurzgesagt',
    'Veritasium',
    'Vsauce',
    'Mark Rober'
  ];

  useEffect(() => {
    setRecentSearches(getRecentSearches());
    setLikedVideos(getLikedVideos());
    checkApiStatus();
  }, []);

  useEffect(() => {
    if (searchResults.length > 0) {
      setSearchResults(sortSearchResults([...searchResults], filters.sortBy));
    }
  }, [filters.sortBy]);

  const checkApiStatus = async () => {
    try {
      const health = await getHealthStatus();
      setApiStatus(health);
      setApiLoading(false);
      return health;
    } catch (error) {
      console.error('API not reachable:', error);
      setApiStatus(null);
      setApiLoading(false);
      return null;
    }
  };

  const sortSearchResults = (results, sortBy) => {
    if (!Array.isArray(results)) return results;

    const sorted = [...results];
    switch (sortBy) {
      case 'views':
        return sorted.sort((a, b) => (b.views || 0) - (a.views || 0));
      case 'date':
        return sorted.sort((a, b) => {
          const dateA = new Date(a.published_at || 0).getTime();
          const dateB = new Date(b.published_at || 0).getTime();
          return dateB - dateA;
        });
      case 'similarity':
        return sorted.sort((a, b) => (b.similarity_score || 0) - (a.similarity_score || 0));
      default:
        return sorted;
    }
  };

  const handleToggleLike = (video) => {
    const updated = toggleLikeVideo(video);
    setLikedVideos(updated);
  };

  const handleSearch = async (query) => {
    if (!query.trim()) return;

    setIsLoading(true);
    setError(null);
    console.log('🔍 Starting search for:', query);
    
    try {
      const health = await checkApiStatus();
      if (!health || health.status !== 'healthy') {
        throw new Error('API server is not available. Please start the FastAPI server on port 8000.');
      }

      const response = await searchVideos(
        query,
        filters.resultsCount,
        filters.channel || null
      );

      console.log('✅ Search results:', response);
      
      if (response.results_count === 0) {
        setError(`No videos found for "${query}". Try different keywords.`);
        setSearchResults([]);
      } else {
        const sortedResults = sortSearchResults(response.results, filters.sortBy);
        setSearchResults(sortedResults);
        setSearchQuery(query);

        const updatedSearches = [
          query,
          ...recentSearches.filter(s => s !== query)
        ].slice(0, 5);
        
        setRecentSearches(updatedSearches);
        saveRecentSearches(updatedSearches);
      }
    } catch (err) {
      console.error('❌ Search error:', err);
      setError(err.message || 'Search failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSummarize = (videoId) => {
    console.log('Summarize video:', videoId);
    window.location.href = `/summarize?video_id=${videoId}`;
  };

  const handleOpenVideo = (videoId) => {
    const matchedVideo = searchResults.find((item) => item.video_id === videoId);
    if (matchedVideo) {
      addWatchHistory(matchedVideo);
    }
    window.open(`https://youtube.com/watch?v=${videoId}`, '_blank');
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3, mt: 8 }}>
      {/* API Status Banner */}
      {!apiLoading && !apiStatus && (
        <Alert 
          severity="error" 
          sx={{ mb: 3 }}
          action={
            <Button 
              color="inherit" 
              size="small" 
              onClick={checkApiStatus}
            >
              Retry
            </Button>
          }
        >
          ⚠️ API server is not reachable. Please make sure:
          <ul style={{ margin: '8px 0', paddingLeft: '20px' }}>
            <li>FastAPI server is running on port 8000</li>
            <li>CORS is enabled in the FastAPI app</li>
            <li>No firewall is blocking the connection</li>
          </ul>
          <Button 
            variant="contained" 
            size="small" 
            sx={{ mt: 1 }}
            onClick={() => window.open('http://localhost:8000/docs', '_blank')}
          >
            Open API Documentation
          </Button>
        </Alert>
      )}

      {/* Search Header */}
      <Box sx={{ mb: 4 }}>
        <Typography 
          variant="h4" 
          sx={{ 
            mb: 2,
            fontWeight: 700,
            background: 'linear-gradient(45deg, #FF0000, #FF6B6B)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          YouTube Semantic Search
        </Typography>
        
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Search through 615+ videos by meaning. Transcript text is not included in this public index.
        </Typography>

        <SearchBar
          onSearch={handleSearch}
          isLoading={isLoading}
          recentSearches={recentSearches}
          onRecentSearchClick={handleSearch}
        />
      </Box>


      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Results Count */}
      {searchResults.length > 0 && (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6">
            Found {searchResults.length} videos for "{searchQuery}"
          </Typography>
          <Chip 
            label={`Similarity Score: High → Low`} 
            sx={{ backgroundColor: 'primary.main', color: 'white' }}
          />
        </Box>
      )}

      {/* Loading State */}
      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
          <CircularProgress />
        </Box>
      ) : (
        <AnimatePresence>
          {/* Results Grid */}
          {searchResults.length > 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <Grid container spacing={3}>
                {searchResults.map((video, index) => (
                  <Grid item xs={12} sm={6} md={4} lg={3} key={video.video_id || index}>
                    <VideoCard
                      video={video}
                      onSummarize={handleSummarize}
                      onOpenVideo={handleOpenVideo}
                      onLike={handleToggleLike}
                      liked={isVideoLiked(video.video_id)}
                    />
                  </Grid>
                ))}
              </Grid>

              {/* Pagination */}
              {searchResults.length > 10 && (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                  <Pagination 
                    count={Math.ceil(searchResults.length / 10)} 
                    color="primary" 
                    sx={{
                      '& .MuiPaginationItem-root': {
                        color: 'white'
                      }
                    }}
                  />
                </Box>
              )}
            </motion.div>
          ) : (
            /* Empty State */
            !isLoading && searchQuery && (
              <EmptyState
                title="No results found"
                description={`No videos found for "${searchQuery}". Try different keywords.`}
                icon="search"
              />
            )
          )}
        </AnimatePresence>
      )}

      {/* Initial State */}
      {!isLoading && searchResults.length === 0 && !searchQuery && (
        <EmptyState
          title="YouTube Semantic Search"
          description="Search through 615+ videos by meaning. This public index does not include transcript text or transcript summaries."
          icon="youtube"
        />
      )}
    </Container>
  );
};

export default SearchPage;