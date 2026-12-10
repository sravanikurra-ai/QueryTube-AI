import React, { useEffect, useState } from 'react';
import {
  Container,
  Box,
  Typography,
  TextField,
  Button,
  Paper,
  Chip,
  Alert
} from '@mui/material';
import { Person, Login, Logout } from '@mui/icons-material';
import { getUserProfile, setUserProfile, clearUserProfile, getLikedVideos, getWatchHistory } from '../utils/storage';

const ProfilePage = () => {
  const [profile, setProfile] = useState(null);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setProfile(getUserProfile());
  }, []);

  const handleLogin = () => {
    if (!username.trim()) {
      setMessage('Please enter a username to continue.');
      return;
    }

    const newProfile = {
      username: username.trim(),
      email: email.trim() || 'user@example.com',
      joined_at: new Date().toISOString(),
      logged_in: true
    };

    setUserProfile(newProfile);
    setProfile(newProfile);
    setMessage('Logged in successfully.');
  };

  const handleLogout = () => {
    clearUserProfile();
    setProfile(null);
    setUsername('');
    setEmail('');
    setMessage('You have been logged out.');
  };

  return (
    <Container maxWidth="md" sx={{ py: 3, mt: 8 }}>
      <Typography variant="h4" sx={{ mb: 2 }}>
        Profile
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Manage your account, view your profile, and see quick app usage stats.
      </Typography>

      {message && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setMessage('')}>
          {message}
        </Alert>
      )}

      {profile?.logged_in ? (
        <Paper sx={{ p: 4, backgroundColor: '#212121' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            <Person sx={{ fontSize: 40, color: '#FF0000' }} />
            <Box>
              <Typography variant="h5">{profile.username}</Typography>
              <Typography variant="body2" color="text.secondary">
                {profile.email}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
            <Chip label={`Liked Videos: ${getLikedVideos().length}`} color="primary" />
            <Chip label={`Watch History: ${getWatchHistory().length}`} color="secondary" />
            <Chip label={`Joined: ${new Date(profile.joined_at).toLocaleDateString()}`} />
          </Box>

          <Button
            variant="contained"
            color="error"
            startIcon={<Logout />}
            sx={{ mt: 4 }}
            onClick={handleLogout}
          >
            Log Out
          </Button>
        </Paper>
      ) : (
        <Paper sx={{ p: 4, backgroundColor: '#212121' }}>
          <Typography variant="h6" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
            <Login /> Sign In
          </Typography>
          <Box sx={{ display: 'grid', gap: 2 }}>
            <TextField
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              fullWidth
              variant="filled"
              InputProps={{ sx: { backgroundColor: '#121212' } }}
            />
            <TextField
              label="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              fullWidth
              variant="filled"
              InputProps={{ sx: { backgroundColor: '#121212' } }}
            />
            <Button
              variant="contained"
              color="primary"
              onClick={handleLogin}
            >
              Log In
            </Button>
          </Box>
        </Paper>
      )}
    </Container>
  );
};

export default ProfilePage;
