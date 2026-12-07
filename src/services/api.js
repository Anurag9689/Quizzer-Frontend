import axios from "axios";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8080"
).replace(/\/+$/, "");

export const TOKEN_KEY = "quizzer_token";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  withCredentials: false,
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getErrorMessage = (error, fallback = "Something went wrong") => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (typeof data === "string" && data.trim()) return data.trim();
    if (data?.error) return data.error;
    if (data?.message) return data.message;
    return error.message || fallback;
  }
  if (error instanceof Error) return error.message || fallback;
  return fallback;
};

export const setAuthToken = (token) => {
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
    delete api.defaults.headers.common.Authorization;
  }
};

export const authAPI = {
  register: (payload) => api.post("/register", payload),
  verifyEmail: async (payload) => {
    const res = await api.post("/verify-email", payload);
    if (res.data?.token) {
      setAuthToken(res.data.token);
    }
    return res;
  },
  login: async (payload) => {
    const res = await api.post("/login", payload);
    if (res.data?.token) {
      setAuthToken(res.data.token);
    }
    return res;
  },
  logout: () => {
    setAuthToken(null);
  },
  forgotPassword: (email) => api.post("/forgot-password", { email }),
  changePassword: (payload) => api.post("/change-password", payload),
  getProfile: () => api.get("/user/profile"),
  updateProfile: (payload) => api.patch("/user/profile", payload),
  getToken: () => sessionStorage.getItem(TOKEN_KEY),
};

export const quizAPI = {
  getTeacherQuizzes: (all = false) =>
    api.get(`/teacher/quiz-events${all ? "?all=true" : ""}`),
  createQuiz: (payload) => api.post("/quiz", payload),
  updateQuiz: (id, payload) => api.put(`/quiz/${id}`, payload),
  cloneQuiz: (id) => api.post(`/quiz/${id}/clone`),
  getQuizDetail: (id) => api.get(`/quiz/${id}`),
  startQuiz: (id) => api.post(`/quiz/${id}/start`),
  pauseQuiz: (id, reason = "") => api.post(`/quiz/${id}/pause`, { reason }),
  resumeQuiz: (id) => api.post(`/quiz/${id}/resume`),
  extendQuiz: (id, extraSeconds) =>
    api.post(`/quiz/${id}/extend`, { extra_seconds: Number(extraSeconds) }),
  advanceQuestion: (id, questionIndex) =>
    api.post(`/quiz/${id}/advance`, { question_index: Number(questionIndex) }),
  submitQuiz: (id) => api.post(`/quiz/${id}/submit`),
  updateQuizSettings: (id, settings) =>
    api.patch(`/quiz/${id}/settings`, settings),
  endQuiz: (id) => api.post(`/quiz/${id}/end`),
  getQuizResults: (id, studentId) =>
    api.get(
      studentId ? `/quiz/${id}/results?student_id=${studentId}` : `/quiz/${id}/results`
    ),
  joinQuiz: (channelCode, passcode = "") =>
    api.post("/quiz/join", { channel_code: channelCode, passcode }),
  getStudentResults: () => api.get("/student/results"),
  deleteQuizEvent: (id) => api.delete(`/quiz-event/delete?id=${id}`),
};

export const questionBankAPI = {
  list: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.course) qs.set("course", params.course);
    if (params.tag) qs.set("tag", params.tag);
    if (params.type) qs.set("type", params.type);
    const suffix = qs.toString();
    return api.get(`/question-bank${suffix ? `?${suffix}` : ""}`);
  },
  create: (payload) => api.post("/question-bank", payload),
  delete: (id) => api.delete(`/question-bank/${id}`),
};

export const mediaAPI = {
  upload: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post("/media/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  list: () => api.get("/media/list"),
  delete: (uuid) => api.delete(`/media/${uuid}`),
};

export const adminAPI = {
  getOverview: () => api.get("/admin/overview"),
  getLiveRooms: () => api.get("/admin/rooms/live"),
  getAuditLogs: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.action) qs.set("action", params.action);
    const suffix = qs.toString();
    return api.get(`/admin/audit-logs${suffix ? `?${suffix}` : ""}`);
  },
  getUserActivity: (id) => api.get(`/admin/users/${id}/activity`),

  getUsers: (includeDeleted = true) =>
    api.get(`/user/list?include_deleted=${includeDeleted}`),
  createUser: (payload) => api.post("/user/create", payload),
  updateUser: (id, payload) => api.patch(`/user/update?id=${id}`, payload),
  deleteUser: (id) => api.delete(`/user/delete?id=${id}`),

  getQuizEvents: (includeDeleted = true) =>
    api.get(`/quiz-event/list?include_deleted=${includeDeleted}`),
  updateQuizEvent: (id, payload) =>
    api.patch(`/quiz-event/update?id=${id}`, payload),
  deleteQuizEvent: (id) => api.delete(`/quiz-event/delete?id=${id}`),

  getEventResults: (includeDeleted = true) =>
    api.get(`/event-result/list?include_deleted=${includeDeleted}`),
  updateEventResult: (id, payload) =>
    api.patch(`/event-result/update?id=${id}`, payload),
  deleteEventResult: (id) => api.delete(`/event-result/delete?id=${id}`),
};

export default api;
