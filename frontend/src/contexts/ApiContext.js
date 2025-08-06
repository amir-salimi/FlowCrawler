import React, { createContext, useContext } from 'react';
import axios from 'axios';

const ApiContext = createContext();

export const useApi = () => {
  const context = useContext(ApiContext);
  if (!context) {
    throw new Error('useApi must be used within an ApiProvider');
  }
  return context;
};

// Create axios instance with base configuration
const createApiInstance = () => {
  const api = axios.create({
    baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000/api',
    timeout: 30000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Request interceptor to add auth token
  api.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Token ${token}`;
      }
      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  // Response interceptor to handle common errors
  api.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        // Token expired or invalid, clear it
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }
  );

  return api;
};

export const ApiProvider = ({ children }) => {
  const apiInstance = createApiInstance();

  // Extended API object with specific methods
  const api = Object.assign(apiInstance, {
    // Authentication methods
    login: (credentials) => apiInstance.post('/auth/login/', credentials),
    register: (userData) => apiInstance.post('/auth/register/', userData),
    logout: () => apiInstance.post('/auth/logout/'),
    getProfile: () => apiInstance.get('/auth/profile/'),

    // Project methods
    getProjects: () => apiInstance.get('/workflows/projects/'),
    getProject: (id) => apiInstance.get(`/workflows/projects/${id}/`),
    createProject: (data) => apiInstance.post('/workflows/projects/', data),
    updateProject: (id, data) => apiInstance.patch(`/workflows/projects/${id}/`, data),
    deleteProject: (id) => apiInstance.delete(`/workflows/projects/${id}/`),

    // Workflow methods
    saveWorkflow: (workflowId, data) => apiInstance.post(`/workflows/workflows/${workflowId}/save_workflow/`, data),
    validateWorkflow: (projectId, data) => apiInstance.post(`/workflows/projects/${projectId}/validate/`, data),

    // Page preview and element inspection
    previewPage: (projectId, data) => apiInstance.post(`/workflows/projects/${projectId}/preview/`, data),
    inspectElements: (projectId, data) => apiInstance.post(`/workflows/projects/${projectId}/elements/`, data),

    // Cookie management
    uploadCookies: (data) => apiInstance.post('/workflows/upload-cookies/', data),

    // Execution methods
    runWorkflow: (projectId, config) => apiInstance.post(`/execution/projects/${projectId}/run/`, config),
    getExecutions: () => apiInstance.get('/execution/executions/'),
    getExecution: (id) => apiInstance.get(`/execution/executions/${id}/`),
    stopExecution: (id) => apiInstance.post(`/execution/executions/${id}/stop/`),
    getExecutionResults: (id) => apiInstance.get(`/execution/executions/${id}/results/`),
    exportCSV: (id) => apiInstance.get(`/execution/executions/${id}/csv/`),
    exportJSON: (id) => apiInstance.get(`/execution/executions/${id}/json/`),
    sendResults: (id, config) => apiInstance.post(`/execution/executions/${id}/send/`, config)
  });

  return (
    <ApiContext.Provider value={api}>
      {children}
    </ApiContext.Provider>
  );
}; 