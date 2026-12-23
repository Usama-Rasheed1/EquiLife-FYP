import { api } from '../lib/api';

const assessmentService = {
  getAssessments: () => api.get('/api/assessments'),
  getAssessmentQuestions: (id) => api.get(`/api/assessments/${encodeURIComponent(id)}/questions`),
  submitAssessment: (id, answers) => api.post(`/api/assessments/${encodeURIComponent(id)}/submit`, { answers }),
  getUserHistory: () => api.get('/api/assessments/user/history'),
  getLatestScores: () => api.get('/api/assessments/user/latest-scores'),
  /** { graphData: { weeks, anxiety, depression, wellbeing } }, null where nothing was taken */
  getGraphTrends: () => api.get('/api/assessments/user/graph-trends'),
  /** { available, trend } or { available: false, weeksCompleted, weeksNeeded } */
  getTrendPrediction: () => api.get('/api/assessments/user/trend-prediction'),
  generateSuggestion: (assessmentType) => api.post('/api/assessments/user/generate-suggestion', { assessmentType }),
};

export default assessmentService;
