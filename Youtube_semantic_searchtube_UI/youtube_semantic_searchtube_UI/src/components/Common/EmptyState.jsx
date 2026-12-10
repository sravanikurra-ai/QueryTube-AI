import React from 'react';
import {
  Box,
  Typography,
  Button
} from '@mui/material';
import {
  Search as SearchIcon,
  YouTube,
  Summarize
} from '@mui/icons-material';

const EmptyState = ({ 
  title, 
  description, 
  icon = 'search',
  actionLabel,
  onAction 
}) => {
  const getIcon = () => {
    switch (icon) {
      case 'youtube':
        return <YouTube sx={{ fontSize: 42, color: 'primary.main' }} />;
      case 'summarize':
        return <Summarize sx={{ fontSize: 42, color: 'secondary.light' }} />;
      default:
        return <SearchIcon sx={{ fontSize: 42, color: 'primary.main' }} />;
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        py: 7,
        px: 2,
        textAlign: 'center',
      }}
    >
      <Box
        sx={{
          width: 82,
          height: 82,
          display: 'grid',
          placeItems: 'center',
          borderRadius: '26px',
          background: 'linear-gradient(145deg, rgba(89, 225, 197, 0.13), rgba(148, 136, 255, 0.12))',
          border: '1px solid rgba(151, 170, 200, 0.15)',
        }}
      >
        {getIcon()}
      </Box>
      
      <Typography 
        variant="h5" 
        sx={{ 
          mt: 3, 
          mb: 1,
          fontWeight: 600 
        }}
      >
        {title}
      </Typography>
      
      <Typography 
        variant="body1" 
        color="text.secondary"
        sx={{ 
          maxWidth: 500,
          mb: 3
        }}
      >
        {description}
      </Typography>
      
      {actionLabel && onAction && (
        <Button
          variant="contained"
          startIcon={icon === 'search' ? <SearchIcon /> : <Summarize />}
          onClick={onAction}
          sx={{
            backgroundColor: 'primary.main',
            color: '#071411',
            '&:hover': { backgroundColor: 'primary.dark' },
          }}
        >
          {actionLabel}
        </Button>
      )}
    </Box>
  );
};

export default EmptyState;