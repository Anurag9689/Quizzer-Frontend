import { Navigate, Route, BrowserRouter as Router, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";

import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import VerifyEmail from "@/pages/VerifyEmail";
import ForgotPassword from "@/pages/ForgotPassword";
import Profile from "@/pages/Profile";

import TeacherDashboard from "@/pages/TeacherDashboard";
import CreateQuiz from "@/pages/CreateQuiz";
import HostQuizRoom from "@/pages/HostQuizRoom";
import QuizResults from "@/pages/QuizResults";

import StudentDashboard from "@/pages/StudentDashboard";
import JoinQuiz from "@/pages/JoinQuiz";
import TakeQuiz from "@/pages/TakeQuiz";

import AdminDashboard from "@/pages/AdminDashboard";

function App() {
  return (
    <Router>
      <AuthProvider>
        <Toaster richColors position="top-right" />
        <Routes>
          {/* Public & Auth */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify" element={<VerifyEmail />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Authenticated Profile */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={["student", "teacher", "admin"]}>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Teacher Workspace */}
          <Route
            path="/teacher/dashboard"
            element={
              <ProtectedRoute allowedRoles={["teacher", "admin"]}>
                <TeacherDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/create-quiz"
            element={
              <ProtectedRoute allowedRoles={["teacher", "admin"]}>
                <CreateQuiz />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/quiz/:id/host"
            element={
              <ProtectedRoute allowedRoles={["teacher", "admin"]}>
                <HostQuizRoom />
              </ProtectedRoute>
            }
          />

          {/* Shared Quiz Results */}
          <Route
            path="/teacher/quiz/:id/results"
            element={
              <ProtectedRoute allowedRoles={["student", "teacher", "admin"]}>
                <QuizResults />
              </ProtectedRoute>
            }
          />
          <Route
            path="/quiz/:id/results"
            element={
              <ProtectedRoute allowedRoles={["student", "teacher", "admin"]}>
                <QuizResults />
              </ProtectedRoute>
            }
          />

          {/* Student Workspace */}
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute allowedRoles={["student", "teacher", "admin"]}>
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/join"
            element={
              <ProtectedRoute allowedRoles={["student", "teacher", "admin"]}>
                <JoinQuiz />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/quiz/:channelCode"
            element={
              <ProtectedRoute allowedRoles={["student", "teacher", "admin"]}>
                <TakeQuiz />
              </ProtectedRoute>
            }
          />

          {/* Admin Console */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
