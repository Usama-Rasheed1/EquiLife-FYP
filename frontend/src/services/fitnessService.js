import { api } from '../lib/api';

export const getPredefinedExercises = async () => (await api.get('/api/fitness/predefined')).exercises;
export const getCustomExercises = async () => (await api.get('/api/fitness/custom')).exercises;
export const createCustomExercise = async (exercise) => (await api.post('/api/fitness/custom', exercise)).exercise;
export const deleteCustomExercise = (id) => api.delete(`/api/fitness/custom/${id}`);

/** Logs an exercise. Logging the same one again on the same day adds to it. */
export async function addExerciseLog(entry) {
  const { log, wasIncremented } = await api.post('/api/fitness/log', entry);
  return { ...log, wasIncremented };
}
export const updateExerciseLog = async (id, changes) => (await api.put(`/api/fitness/log/${id}`, changes)).log;
export const deleteExerciseLog = (id) => api.delete(`/api/fitness/log/${id}`);

/** The week that `date` belongs to: { weekStart, activities: { Monday: [], ... } } */
export const getExerciseLogsByWeek = (date) => api.get('/api/fitness/logs/week', { date });
