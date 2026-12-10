import React from 'react';
import {
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Box,
  Typography,
  ListItemButton,
  Paper,
} from '@mui/material';
import {
  Search,
  VideoLibrary,
  Summarize,
  Dashboard,
  AutoAwesome,
  History,
  ThumbUp,
  Person
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { summaryGenerationEnabled } from '../../services/api';

const drawerWidth = 252;

const menuItems = [
  { text: 'Discover', icon: <Search />, path: '/search' },
  { text: 'Video library', icon: <VideoLibrary />, path: '/videos' },
  ...(summaryGenerationEnabled ? [{ text: 'Summarize', icon: <Summarize />, path: '/summarize' }] : []),
  { text: 'Insights', icon: <Dashboard />, path: '/dashboard' },
];

const secondaryItems = [
  { text: 'History', icon: <History />, path: '/history' },
  { text: 'Liked Videos', icon: <ThumbUp />, path: '/liked' },
  { text: 'Profile', icon: <Person />, path: '/profile' },
];

const Sidebar = ({ mobileOpen, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const isSelected = (path) => {
    if (path === '/search') {
      return location.pathname === '/' || location.pathname.startsWith('/search');
    }

    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const handleNavigate = (path) => {
    navigate(path);
    onClose();
  };

  const drawer = (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100%', overflowX: 'hidden' }}>
      <Box sx={{ px: 2.5, pt: 2.5, pb: 1 }}>
        <Typography variant="overline" sx={{ color: 'text.secondary', letterSpacing: '0.12em', fontSize: '0.65rem', fontWeight: 700 }}>
          Explore
        </Typography>
      </Box>

      <List disablePadding sx={{ px: 1.25 }}>
        {menuItems.map((item) => {
          const selected = isSelected(item.path);

          return (
            <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                selected={selected}
                onClick={() => handleNavigate(item.path)}
                sx={{
                  minHeight: 46,
                  borderRadius: 2.5,
                  px: 1.5,
                  '&.Mui-selected': {
                    color: 'primary.main',
                    bgcolor: 'rgba(89, 225, 197, 0.1)',
                    '&:hover': { bgcolor: 'rgba(89, 225, 197, 0.15)' },
                    '&:before': {
                      content: '""',
                      position: 'absolute',
                      left: 0,
                      top: 10,
                      bottom: 10,
                      width: 3,
                      borderRadius: 4,
                      bgcolor: 'primary.main',
                    },
                  },
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.045)' },
                }}
              >
                <ListItemIcon sx={{ minWidth: 38, color: selected ? 'primary.main' : 'text.secondary' }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.text}
                  primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: selected ? 650 : 500 }}
                />
                {item.text === 'Discover' && <AutoAwesome sx={{ fontSize: 16, color: selected ? 'primary.main' : 'text.secondary', opacity: 0.8 }} />}
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider sx={{ borderColor: 'rgba(151, 170, 200, 0.12)', mx: 2, my: 2 }} />

      <Box sx={{ px: 2.5, pb: 1 }}>
        <Typography variant="overline" sx={{ color: 'text.secondary', letterSpacing: '0.12em', fontSize: '0.65rem', fontWeight: 700 }}>
          Your space
        </Typography>
      </Box>

      <List disablePadding sx={{ px: 1.25 }}>
        {secondaryItems.map((item) => {
          const selected = isSelected(item.path);

          return (
            <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                selected={selected}
                onClick={() => handleNavigate(item.path)}
                sx={{
                  minHeight: 44,
                  borderRadius: 2.5,
                  px: 1.5,
                  '&.Mui-selected': { color: 'primary.main', bgcolor: 'rgba(89, 225, 197, 0.1)' },
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.045)' },
                }}
              >
                <ListItemIcon sx={{ minWidth: 38, color: selected ? 'primary.main' : 'text.secondary' }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText primary={item.text} primaryTypographyProps={{ fontSize: '0.88rem', fontWeight: selected ? 650 : 500 }} />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Box sx={{ flexGrow: 1 }} />

      <Paper
        variant="outlined"
        sx={{
          m: 1.75,
          p: 1.75,
          borderColor: 'rgba(151, 170, 200, 0.15)',
          bgcolor: 'rgba(255,255,255,0.025)',
          borderRadius: 3,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
          <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'success.main', boxShadow: '0 0 12px rgba(89, 215, 165, 0.7)' }} />
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, letterSpacing: '0.07em' }}>
            INDEX READY
          </Typography>
        </Box>
        <Typography variant="body2" sx={{ fontWeight: 650 }}>615+ videos</Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, lineHeight: 1.5 }}>
          Public demo search uses video metadata and embeddings.
        </Typography>
      </Paper>
    </Box>
  );

  return (
    <Box
      component="nav"
      aria-label="Primary navigation"
      sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
    >
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onClose}
        ModalProps={{
          keepMounted: true,
        }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: drawerWidth,
            top: '72px',
            height: 'calc(100% - 72px)',
            bgcolor: '#0c1422',
            borderRight: '1px solid rgba(151, 170, 200, 0.12)',
          },
        }}
      >
        {drawer}
      </Drawer>
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', md: 'block' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: drawerWidth,
            top: '72px',
            height: 'calc(100% - 72px)',
            bgcolor: '#0c1422',
            borderRight: '1px solid rgba(151, 170, 200, 0.12)',
          },
        }}
        open
      >
        {drawer}
      </Drawer>
    </Box>
  );
};

export default Sidebar;