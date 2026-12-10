const RECENT_SEARCHES_KEY = 'ytss_recent_searches';
const WATCH_HISTORY_KEY = 'ytss_watch_history';
const LIKED_VIDEOS_KEY = 'ytss_liked_videos';
const USER_PROFILE_KEY = 'ytss_user_profile';

const safeParse = (value) => {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

export const getRecentSearches = () => {
  return safeParse(localStorage.getItem(RECENT_SEARCHES_KEY)) || [];
};

export const saveRecentSearches = (searches) => {
  localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(searches));
};

export const getWatchHistory = () => {
  return safeParse(localStorage.getItem(WATCH_HISTORY_KEY)) || [];
};

export const addWatchHistory = (video) => {
  if (!video || !video.video_id) return [];

  const history = getWatchHistory();
  const newEntry = {
    video_id: video.video_id,
    title: video.title || 'Untitled Video',
    channel: video.channel || 'Unknown Channel',
    viewed_at: new Date().toISOString(),
    duration: video.duration || 'Unknown',
    published_at: video.published_at || ''
  };

  const filtered = history.filter((item) => item.video_id !== video.video_id);
  const updated = [newEntry, ...filtered].slice(0, 30);
  localStorage.setItem(WATCH_HISTORY_KEY, JSON.stringify(updated));
  return updated;
};

export const clearWatchHistory = () => {
  localStorage.removeItem(WATCH_HISTORY_KEY);
  return [];
};

export const getLikedVideos = () => {
  return safeParse(localStorage.getItem(LIKED_VIDEOS_KEY)) || [];
};

export const saveLikedVideos = (videos) => {
  localStorage.setItem(LIKED_VIDEOS_KEY, JSON.stringify(videos));
};

export const isVideoLiked = (videoId) => {
  if (!videoId) return false;
  return getLikedVideos().some((video) => video.video_id === videoId);
};

export const toggleLikeVideo = (video) => {
  if (!video || !video.video_id) return getLikedVideos();

  const existing = getLikedVideos();
  const index = existing.findIndex((item) => item.video_id === video.video_id);

  if (index >= 0) {
    const updated = existing.filter((item) => item.video_id !== video.video_id);
    saveLikedVideos(updated);
    return updated;
  }

  const newVideo = {
    video_id: video.video_id,
    title: video.title || 'Untitled Video',
    channel: video.channel || 'Unknown Channel',
    views: video.views || 0,
    duration: video.duration || 'Unknown',
    published_at: video.published_at || '',
    content_preview: video.content_preview || ''
  };

  const updated = [newVideo, ...existing].slice(0, 50);
  saveLikedVideos(updated);
  return updated;
};

export const getUserProfile = () => {
  return safeParse(localStorage.getItem(USER_PROFILE_KEY)) || null;
};

export const setUserProfile = (profile) => {
  localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
};

export const clearUserProfile = () => {
  localStorage.removeItem(USER_PROFILE_KEY);
};
