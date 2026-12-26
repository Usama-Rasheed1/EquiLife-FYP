import { api } from '../lib/api';

export const getGoals = async () => (await api.get('/api/goals')).goals;
export const getAvailableGoals = async () => (await api.get('/api/goals/available')).availableGoals;
export const getLatestAssessments = async () => (await api.get('/api/goals/latest-assessments')).latestAssessments;
export const startGoal = async (goalType, improvementDirection) =>
  (await api.post('/api/goals/start', { goalType, improvementDirection })).goal;
export const restartGoal = async (goalId) => (await api.post(`/api/goals/${goalId}/restart`)).goal;
export const endGoal = (goalId) => api.delete(`/api/goals/${goalId}`);
