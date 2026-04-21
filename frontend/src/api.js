import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// 健康检查
export const checkHealth = () => api.get('/health');

// 数据收集
export const collectData = (data) => api.post('/data/collect', data);
export const collectDataBatch = (dataList) => api.post('/data/collect/batch', dataList);

// 数据查询
export const getLatestData = (limit = 20) => api.get('/data/latest', { params: { limit } });
export const getDataTypes = () => api.get('/data/types');
export const getDataSources = () => api.get('/data/sources');
export const getDataBySource = (sourceId, limit = 20) =>
  api.get(`/data/source/${sourceId}`, { params: { limit } });

// AI 分析
export const queryAnalysis = (data) => api.post('/analysis/query', data);
export const generateReport = (params) => api.get('/analysis/report', { params });

// AI 对话
export const chatWithAI = (message) => api.post('/chat', { message });

// 知识库管理
export const addFaultCase = (data) => api.post('/knowledge/fault-case', data);
export const addFaultCases = (dataList) => api.post('/knowledge/fault-case/batch', dataList);
export const searchKnowledge = (query, topK = 5) =>
  api.get('/knowledge/search', { params: { query, topK } });
export const listKnowledge = (limit = 50) =>
  api.get('/knowledge/list', { params: { limit } });
export const deleteFaultCase = (id) => api.delete(`/knowledge/fault-case/${id}`);

export default api;
