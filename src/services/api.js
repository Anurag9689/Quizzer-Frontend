import axios from 'axios';
import { handleApiError } from '@/utils/errorHandler';

const API_BASE_URL = import.meta.env.VITE_API_URL;

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: false
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor
api.interceptors.response.use(
  (response) => {
    console.group('API Response');
    console.log('URL:', response.config.url);
    console.log('Method:', response.config.method?.toUpperCase());
    console.log('Status:', response.status);
    console.log('Response Data:', response.data);
    console.groupEnd();
    return response;
  },
  (error) => {
    handleApiError(error);
    throw error;
  }
);

// Auth API
export const authAPI = {
  register: async (email, password, role, admin_key) => {
    const response = await api.post('/register', 
      { "email": email, "password": password, "role": role, "admin_key": admin_key }
    );
    return response;
  },
  
  login: async (email, password) => {
    const response = await api.post('/login', 
      { "email": email, "password": password }
    );
    const { token } = response.data;
    sessionStorage.setItem('token', token);
    return { token: token };
  },
  
  logout: () => {
    sessionStorage.removeItem('token');
  },

  verifyEmail: async (email, otp) => {
    const response = await api.post('/verify-email', 
      { "email": email.trim(), "otp": otp.trim() }
    );
    return response;
  },

  forgotPassword: async (email) => {
    const response = await api.post("/forgot-password", { "email": email });
    return response;
  },

  changePassword: async (email, newPassword, otp) => {
    const response = await api.post("/change-password",
      { "email": email.trim(), "password": newPassword.trim(), "otp": otp.trim() }
    );
    return response;
  },

  getProfile: async () => {
    const response = await api.get("/user/profile");
    return response;
  },

  getToken: () => {
    return sessionStorage.getItem('token');
  }
};

// Admin API
export const adminAPI = {
  // User Management
  createUser: async (userData) => {
    const response = await api.post('/user/create', userData);
    return response;
  },
  
  getUsers: async () => {
    const response = await api.get('/user/list');
    return response;
  },
  
  getUser: async (id) => {
    const response = await api.get(`/user/detail?id=${id}`);
    return response;
  },
  
  updateUser: async (id, updateData) => {
    const response = await api.patch(`/user/update?id=${id}`, updateData);
    return response;
  },
  
  deleteUser: async (id) => {
    const response = await api.delete(`/user/delete?id=${id}`);
    return response;
  },

  // User Details Management
  createUserDetail: async (userDetailData) => {
    const response = await api.post('/user-detail/create', userDetailData);
    return response;
  },

  getUserDetails: async () => {
    const response = await api.get('/user-detail/list');
    return response;
  },

  getUserDetail: async (id) => {
    const response = await api.get(`/user-detail/detail?id=${id}`);
    return response;
  },

  updateUserDetail: async (id, updateData) => {
    const response = await api.patch(`/user-detail/update?id=${id}`, updateData);
    return response;
  },

  deleteUserDetail: async (id) => {
    const response = await api.delete(`/user-detail/delete?id=${id}`);
    return response;
  },

  // Quiz Event Management
  createQuizEvent: async (quizEventData) => {
    const response = await api.post('/quiz-event/create', quizEventData);
    return response;
  },

  getQuizEvents: async () => {
    const response = await api.get('/quiz-event/list');
    return response;
  },

  getQuizEvent: async (id) => {
    const response = await api.get(`/quiz-event/detail?id=${id}`);
    return response;
  },

  updateQuizEvent: async (id, updateData) => {
    const response = await api.patch(`/quiz-event/update?id=${id}`, updateData);
    return response;
  },

  deleteQuizEvent: async (id) => {
    const response = await api.delete(`/quiz-event/delete?id=${id}`);
    return response;
  },

  // Event Result Management
  createEventResult: async (eventResultData) => {
    const response = await api.post('/event-result/create', eventResultData);
    return response;
  },

  getEventResults: async () => {
    const response = await api.get('/event-result/list');
    return response;
  },

  getEventResult: async (id) => {
    const response = await api.get(`/event-result/detail?id=${id}`);
    return response;
  },

  updateEventResult: async (id, updateData) => {
    const response = await api.patch(`/event-result/update?id=${id}`, updateData);
    return response;
  },

  deleteEventResult: async (id) => {
    const response = await api.delete(`/event-result/delete?id=${id}`);
    return response;
  }
};

// Teacher API
export const teacherAPI = {
  getMyQuizEvents: async () => {
    const response = await api.get('/teacher/quiz-events');
    return response;
  },

  createQuizEvent: async (quizEventData) => {
    const response = await api.post('/teacher/quiz-event/create', quizEventData);
    return response;
  },

  getQuizEventAnalytics: async (quizEventId) => {
    const response = await api.get(`/teacher/quiz-event/${quizEventId}/analytics`);
    return response;
  }
};

// Student API
export const studentAPI = {
  getAvailableQuizEvents: async () => {
    const response = await api.get('/student/quiz-events');
    return response;
  },

  joinQuizEvent: async (channelCode) => {
    const response = await api.post('/student/quiz-event/join', { channel_code: channelCode });
    return response;
  },

  submitQuizAnswers: async (quizEventId, answers) => {
    const response = await api.post(`/student/quiz-event/${quizEventId}/submit`, { answers });
    return response;
  },

  getMyResults: async () => {
    const response = await api.get('/student/results');
    return response;
  }
};

// Utility function to set auth token
export const setAuthToken = (token) => {
  if (token) {
    sessionStorage.setItem('token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    sessionStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
  }
};