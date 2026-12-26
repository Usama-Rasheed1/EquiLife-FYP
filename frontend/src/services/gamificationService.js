import { api } from '../lib/api';

export const getProfile = () => api.get('/api/gamification/profile');
export const getChallenges = async () => (await api.get('/api/gamification/challenges')).challenges;
export const getLeaderboard = async () => (await api.get('/api/gamification/leaderboard')).leaderboard;
export const getRank = () => api.get('/api/gamification/rank');
export const startChallenge = (challengeId) => api.post('/api/gamification/challenge/start', { challengeId });
export const checkIn = (challengeId) => api.post('/api/gamification/challenge/update', { challengeId });
export const leaveChallenge = (challengeId) => api.post('/api/gamification/challenge/delete', { challengeId });
