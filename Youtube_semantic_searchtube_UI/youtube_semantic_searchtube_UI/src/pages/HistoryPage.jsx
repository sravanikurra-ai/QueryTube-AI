import React, { useEffect, useState } from 'react';
import {
  Container,
  Box,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemText,
  Divider,
  Button,
  Chip
} from '@mui/material';
import { History, Search, RemoveCircleOutline } from '@mui/icons-material';
import { getRecentSearches, getWatchHistory, clearWatchHistory } from '../utils/storage';

const HistoryPage = () => {
  const [searchHistory, setSearchHistory] = useState([]);
  const [watchHistory, setWatchHistory] = useState([]);

  useEffect(() => {
    setSearchHistory(getRecentSearches());
    setWatchHistory(getWatchHistory());
  }, []);

  const handleClearHistory = () => {
    clearWatchHistory();
    setWatchHistory([]);
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3, mt: 8 }}>
      <Typography variant="h4" sx={{ mb: 2 }}>
        History
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Your recent searches and watch history are stored locally in the browser.
      </Typography>

      <GridContainer>
        <Paper sx={{ p: 3, bgcolor: 'background.paper', mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 1 }}>
            <History color="primary" />
            <Typography variant="h6">Watch History</Typography>
          </Box>

          {watchHistory.length === 0 ? (
            <Typography color="text.secondary">No watched videos yet. Open a video to start recording history.</Typography>
          ) : (
            <List>
              {watchHistory.map((item) => (
                <React.Fragment key={item.video_id}>
                  <ListItem>
                    <ListItemText
                      primary={item.title}
                      secondary={
                        item.channel
                          ? `${item.channel} • ${new Date(item.viewed_at).toLocaleString()}`
                          : new Date(item.viewed_at).toLocaleString()
                      }
                    />
                    <Chip label={item.duration} size="small" color="secondary" />
                  </ListItem>
                  <Divider sx={{ borderColor: 'rgba(151, 170, 200, 0.14)' }} />
                </React.Fragment>
              ))}
            </List>
          )}

          {watchHistory.length > 0 && (
            <Button
              variant="outlined"
              color="error"
              onClick={handleClearHistory}
              sx={{ mt: 2 }}
              startIcon={<RemoveCircleOutline />}
            >
              Clear Watch History
            </Button>
          )}
        </Paper>

        <Paper sx={{ p: 3, bgcolor: 'background.paper' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 1 }}>
            <Search color="primary" />
            <Typography variant="h6">Recent Searches</Typography>
          </Box>

          {searchHistory.length === 0 ? (
            <Typography color="text.secondary">Perform a search to populate your recent search history.</Typography>
          ) : (
            <List>
              {searchHistory.map((query, index) => (
                <React.Fragment key={`${query}-${index}`}>
                  <ListItem>
                    <ListItemText primary={query} />
                  </ListItem>
                  <Divider sx={{ borderColor: 'rgba(151, 170, 200, 0.14)' }} />
                </React.Fragment>
              ))}
            </List>
          )}
        </Paper>
      </GridContainer>
    </Container>
  );
};

const GridContainer = ({ children }) => (
  <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
    {children}
  </Box>
);

export default HistoryPage;
