import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Box } from '@mui/material';
import theme from './styles/theme';
import Header from './components/Layout/Header';
import Sidebar from './components/Layout/Sidebar';
import SearchPage from './pages/SearchPage';
import VideosPage from './pages/VideosPage';
import SummaryPage from './pages/SummaryPage';
import DashboardPage from './pages/DashboardPage';
import HistoryPage from './pages/HistoryPage';
import LikedVideosPage from './pages/LikedVideosPage';
import ProfilePage from './pages/ProfilePage';
import VideoDetailsPage from './pages/VideoDetailsPage';
import { summaryGenerationEnabled } from './services/api';
import './App.css';

function App() {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Box className="app-shell" sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
          <Header
            onMenuClick={handleDrawerToggle}
          />

          <Sidebar
            mobileOpen={mobileOpen}
            onClose={() => setMobileOpen(false)}
          />

          <Box
            component="main"
            className="app-main"
            sx={{
              flexGrow: 1,
              minWidth: 0,
              px: { xs: 2, sm: 3, md: 4 },
              pb: 5,
            }}
          >
            <Routes>
              <Route path="/" element={<SearchPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/videos" element={<VideosPage />} />
              <Route path="/videos/:videoId" element={<VideoDetailsPage />} />
              <Route
                path="/summarize"
                element={summaryGenerationEnabled ? <SummaryPage /> : <Navigate to="/search" replace />}
              />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/liked" element={<LikedVideosPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Routes>
          </Box>
        </Box>
      </Router>
    </ThemeProvider>
  );
}

export default App;