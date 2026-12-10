import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Box,
  Typography,
  Chip,
  CircularProgress,
  Alert,
  Button,
  Pagination
} from '@mui/material';
import {
  AutoAwesome,
  Search as SearchIcon,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import SearchBar from '../components/Search/SearchBar';
import VideoCard from '../components/Video/VideoCard';
import EmptyState from '../components/Common/EmptyState';
import { searchVideos, getHealthStatus } from '../services/api';
import {
  getRecentSearches,
  saveRecentSearches,
  addWatchHistory,
  getLikedVideos,
  toggleLikeVideo,
  isVideoLiked
} from '../utils/storage';

const SEARCH_RESULT_LIMIT = 5;

const SearchPage = () => {
  const suggestedSearches = [
    'How do black holes work?',
    'Creative ways to learn coding',
    'Why do we dream?',
  ];

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [recentSearches, setRecentSearches] = useState(getRecentSearches());
  const [, setLikedVideos] = useState(getLikedVideos());
  const [apiStatus, setApiStatus] = useState(null);
  const [apiLoading, setApiLoading] = useState(true);

  useEffect(() => {
    setRecentSearches(getRecentSearches());
    setLikedVideos(getLikedVideos());
    checkApiStatus();
  }, []);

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
        SEARCH_RESULT_LIMIT,
        null
      );

      console.log('✅ Search results:', response);
      
      if (response.results_count === 0) {
        setError(`No videos found for "${query}". Try different keywords.`);
        setSearchResults([]);
      } else {
        const sortedResults = sortSearchResults(response.results, 'relevance');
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

      <Box sx={{ mb: 4, maxWidth: 1040 }}>
        <Chip
          icon={<AutoAwesome />}
          label="MEANING-FIRST VIDEO DISCOVERY"
          size="small"
          sx={{
            mb: 2,
            px: 0.5,
            bgcolor: 'rgba(148, 136, 255, 0.1)',
            color: '#c4bdff',
            border: '1px solid rgba(148, 136, 255, 0.2)',
            '& .MuiChip-icon': { color: 'secondary.light' },
            letterSpacing: '0.06em',
            fontSize: '0.65rem',
          }}
        />
        <Typography
          variant="h3"
          sx={{
            mb: 1.5,
            maxWidth: 760,
            fontSize: { xs: '2rem', sm: '2.7rem', md: '3.2rem' },
            lineHeight: 1.08,
            fontWeight: 750,
            letterSpacing: '-0.045em',
          }}
        >
          Find videos by meaning,{' '}
          <Box component="span" className="gradient-text">
            not just keywords.
          </Box>
        </Typography>

        <Typography variant="body1" color="text.secondary" sx={{ mb: 2.5, maxWidth: 700 }}>
          Describe an idea, question, or moment. QueryTube searches across 615+ videos using semantic matching.
        </Typography>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
          <Chip
            icon={<SearchIcon />}
            label="615+ videos indexed"
            size="small"
            sx={{ bgcolor: 'rgba(89, 225, 197, 0.08)', color: 'primary.light', '& .MuiChip-icon': { color: 'primary.main' } }}
          />
          <Chip
            label="Public index: metadata + embeddings"
            size="small"
            variant="outlined"
            sx={{ borderColor: 'rgba(151, 170, 200, 0.19)', color: 'text.secondary' }}
          />
        </Box>

        <SearchBar
          onSearch={handleSearch}
          isLoading={isLoading}
          recentSearches={recentSearches}
          onRecentSearchClick={handleSearch}
        />

        {!isLoading && searchResults.length === 0 && !searchQuery && (
          <Box sx={{ mt: 2.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.25, fontWeight: 600 }}>
              TRY A SEARCH
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {suggestedSearches.map((suggestion) => (
                <Chip
                  key={suggestion}
                  label={suggestion}
                  onClick={() => handleSearch(suggestion)}
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.035)',
                    border: '1px solid rgba(151, 170, 200, 0.16)',
                    color: 'text.secondary',
                    '&:hover': {
                      bgcolor: 'rgba(89, 225, 197, 0.1)',
                      borderColor: 'rgba(89, 225, 197, 0.35)',
                      color: 'text.primary',
                    },
                  }}
                />
              ))}
            </Box>
          </Box>
        )}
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

    </Container>
  );
};

export default SearchPage;