import { api } from '../lib/api';

export const getPredefinedFoods = async () => (await api.get('/api/foods/predefined')).foods;
export const getCustomFoods = async () => (await api.get('/api/foods/custom')).foods;
export const createCustomFood = async (food) => (await api.post('/api/foods/custom', food)).food;

/** { dailyLog, meals: { Breakfast, Lunch, Dinner, Snacks } } for one day */
export const getDay = (date) => api.get('/api/meals/daily', { date });
export const getHistory = async (range, date) => (await api.get('/api/meals/history', { range, date })).data;
export const logMeal = (entry) => api.post('/api/meals/log', entry);
export const updateMeal = (id, quantity) => api.put(`/api/meals/${id}`, { quantity });
export const deleteMeal = (id) => api.delete(`/api/meals/${id}`);

export const getTodayDiet = async () => (await api.get('/api/nutrition')).diet;
export const saveTodayDiet = async (diet) => (await api.post('/api/nutrition', diet)).diet;
