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

import AdminOverview from "@/pages/admin/AdminOverview";
import AdminLiveRooms from "@/pages/admin/AdminLiveRooms";
import AdminPeople from "@/pages/admin/AdminPeople";
import AdminQuizzes from "@/pages/admin/AdminQuizzes";
import AdminResults from "@/pages/admin/AdminResults";
import AdminMedia from "@/pages/admin/AdminMedia";
import AdminAuditLogs from "@/pages/admin/AdminAuditLogs";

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
            path="/teacher/quiz/:id/edit"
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

          {/* Admin Console (Hierarchical) */}
          <Route
            path="/admin/dashboard"
            element={<Navigate to="/admin/overview" replace />}
          />
          <Route
            path="/admin/overview"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminOverview />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/live"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminLiveRooms />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/people"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminPeople />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/quizzes"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminQuizzes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/results"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminResults />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/media"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminMedia />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/audit"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminAuditLogs />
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
