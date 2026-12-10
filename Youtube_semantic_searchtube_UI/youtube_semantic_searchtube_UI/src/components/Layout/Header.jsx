import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Box,
  Chip,
} from '@mui/material';
import {
  Menu as MenuIcon,
  AccountCircle,
  YouTube,
  VideoLibrary,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

const Header = ({ onMenuClick }) => {
  const navigate = useNavigate();

  return (
    <AppBar
      position="fixed"
      sx={{
        zIndex: (theme) => theme.zIndex.drawer + 1,
        backgroundColor: 'rgba(8, 14, 27, 0.86)',
        borderBottom: '1px solid rgba(151, 170, 200, 0.12)',
        backdropFilter: 'blur(18px)',
        boxShadow: 'none',
      }}
    >
      <Toolbar sx={{ minHeight: '72px !important', px: { xs: 2, md: 3 } }}>
        <IconButton
          color="inherit"
          aria-label="open drawer"
          edge="start"
          onClick={onMenuClick}
          sx={{ mr: 1.5, display: { md: 'none' } }}
        >
          <MenuIcon />
        </IconButton>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer',
            gap: 1.25,
            minWidth: 0,
          }}
          onClick={() => navigate('/')}
        >
          <Box
            sx={{
              width: 40,
              height: 40,
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              borderRadius: '13px',
              color: '#fff',
              background: 'linear-gradient(135deg, #ff7785, #ff9a79)',
              boxShadow: '0 7px 20px rgba(255, 119, 133, 0.2)',
            }}
          >
            <YouTube sx={{ fontSize: 24 }} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography component="div" noWrap sx={{ fontSize: '1.05rem', fontWeight: 750, letterSpacing: '-0.025em' }}>
                QueryTube
              </Typography>
              <Chip
                label="AI"
                size="small"
                sx={{
                  height: 20,
                  bgcolor: 'rgba(148, 136, 255, 0.16)',
                  color: '#c4bdff',
                  fontSize: '0.65rem',
                }}
              />
            </Box>
            <Typography
              variant="caption"
              noWrap
              sx={{ display: { xs: 'none', sm: 'block' }, color: 'text.secondary', letterSpacing: '0.08em', fontSize: '0.62rem' }}
            >
              SEMANTIC VIDEO SEARCH
            </Typography>
          </Box>
        </Box>

        <Box sx={{ flexGrow: 1 }} />

        <Chip
          icon={<VideoLibrary sx={{ fontSize: 16 }} />}
          label="615+ videos"
          size="small"
          sx={{
            display: { xs: 'none', md: 'flex' },
            mr: 1.5,
            bgcolor: 'rgba(89, 225, 197, 0.08)',
            color: 'text.secondary',
            border: '1px solid rgba(89, 225, 197, 0.16)',
            '& .MuiChip-icon': { color: 'primary.main' },
          }}
        />
        <IconButton
          aria-label="Open profile"
          color="inherit"
          onClick={() => navigate('/profile')}
          sx={{ border: '1px solid rgba(151, 170, 200, 0.15)', bgcolor: 'rgba(255,255,255,0.035)' }}
        >
          <AccountCircle />
        </IconButton>
      </Toolbar>
    </AppBar>
  );
};

export default Header;