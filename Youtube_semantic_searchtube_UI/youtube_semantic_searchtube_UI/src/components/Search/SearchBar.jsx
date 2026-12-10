import React, { useState } from 'react';
import {
  Paper,
  InputBase,
  IconButton,
  Box,
  CircularProgress,
  Chip,
  Typography,
  Button,
} from '@mui/material';
import {
  Search as SearchIcon,
  Clear as ClearIcon,
  FilterList as FilterIcon
} from '@mui/icons-material';
import { motion } from 'framer-motion';

const SearchBar = ({ 
  onSearch, 
  isLoading, 
  recentSearches = [],
  onRecentSearchClick 
}) => {
  const [query, setQuery] = useState('');
  const [showRecent, setShowRecent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  const handleClear = () => {
    setQuery('');
    setShowRecent(false);
  };

  return (
    <Box sx={{ position: 'relative', width: '100%', maxWidth: 820 }}>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Paper
          component="form"
          onSubmit={handleSubmit}
          sx={{
            p: 0.75,
            display: 'flex',
            alignItems: 'center',
            bgcolor: 'rgba(17, 27, 45, 0.82)',
            border: '1px solid rgba(151, 170, 200, 0.2)',
            borderRadius: 3,
            boxShadow: '0 18px 50px rgba(0, 0, 0, 0.2)',
            transition: 'border-color 160ms ease, box-shadow 160ms ease',
            '&:hover': {
              borderColor: 'rgba(89, 225, 197, 0.45)',
            },
            '&:focus-within': {
              borderColor: 'primary.main',
              boxShadow: '0 0 0 3px rgba(89, 225, 197, 0.11), 0 18px 50px rgba(0, 0, 0, 0.24)',
            },
          }}
        >
          <IconButton aria-label="Search" sx={{ p: 1.25, color: 'primary.main' }}>
            <SearchIcon />
          </IconButton>
          
          <InputBase
            sx={{
              ml: 0.5,
              flex: 1,
              minWidth: 0,
              color: 'text.primary',
              '& input': { py: 1.6, fontSize: { xs: '0.95rem', sm: '1.05rem' } },
              '& input::placeholder': { color: 'text.secondary', opacity: 0.85 },
            }}
            placeholder="Describe a topic, question, or moment..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setShowRecent(true)}
            autoComplete="off"
          />
          
          {query && (
            <IconButton aria-label="Clear search" onClick={handleClear} sx={{ color: 'text.secondary' }}>
              <ClearIcon />
            </IconButton>
          )}
          
          <Button
            type="submit" 
            variant="contained"
            startIcon={isLoading ? <CircularProgress size={16} color="inherit" /> : <SearchIcon />}
            disabled={isLoading || !query.trim()}
            sx={{ minWidth: { xs: 44, sm: 132 }, py: 1.35, px: { xs: 1.2, sm: 2 }, borderRadius: 2.5 }}
          >
            <Typography component="span" sx={{ display: { xs: 'none', sm: 'inline' }, fontWeight: 650 }}>
              {isLoading ? 'Searching' : 'Search'}
            </Typography>
          </Button>
        </Paper>
      </motion.div>

      {/* Recent Searches */}
      {showRecent && recentSearches.length > 0 && (
        <Paper
          sx={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            mt: 1,
            p: 2,
            bgcolor: '#111b2d',
            border: '1px solid rgba(151, 170, 200, 0.18)',
            borderRadius: 3,
            zIndex: 1000,
            boxShadow: '0 18px 40px rgba(0,0,0,0.3)',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
            <FilterIcon sx={{ mr: 1, fontSize: 18 }} />
            <Typography variant="body2" color="text.secondary">
              Recent Searches
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {recentSearches.map((search, index) => (
              <Chip
                key={index}
                label={search}
                size="small"
                onClick={() => {
                  setQuery(search);
                  onRecentSearchClick(search);
                  setShowRecent(false);
                }}
                sx={{
                  bgcolor: 'rgba(255, 255, 255, 0.055)',
                  border: '1px solid rgba(151, 170, 200, 0.12)',
                  '&:hover': {
                    bgcolor: 'rgba(89, 225, 197, 0.12)',
                  }
                }}
              />
            ))}
          </Box>
        </Paper>
      )}
    </Box>
  );
};

export default SearchBar;