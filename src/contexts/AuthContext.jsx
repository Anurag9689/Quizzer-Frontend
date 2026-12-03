import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { authAPI, getErrorMessage } from "@/services/api";

const AuthContext = createContext(null);

export function getDashboardPath(role) {
  switch (role) {
    case "admin":
      return "/admin/dashboard";
    case "teacher":
      return "/teacher/dashboard";
    case "student":
    default:
      return "/student/dashboard";
  }
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState(() => authAPI.getToken());
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const refreshProfile = useCallback(async () => {
    const activeToken = authAPI.getToken();
    setToken(activeToken);
    if (!activeToken) {
      setCurrentUser(null);
      return null;
    }
    try {
      const res = await authAPI.getProfile();
      setCurrentUser(res.data);
      return res.data;
    } catch {
      authAPI.logout();
      setToken(null);
      setCurrentUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await refreshProfile();
      if (active) setLoading(false);
    };
    init();
    return () => {
      active = false;
    };
  }, [refreshProfile]);

  const login = async (email, password) => {
    try {
      const res = await authAPI.login({ email, password });
      setToken(authAPI.getToken());
      const user = res.data?.user || (await refreshProfile());
      setCurrentUser(user);
      return { ok: true, user };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err, "Login failed") };
    }
  };

  const register = async ({ email, password, role, fullName, adminKey }) => {
    try {
      const res = await authAPI.register({
        email,
        password,
        role,
        full_name: fullName,
        admin_key: adminKey || "",
      });
      return { ok: true, data: res.data };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err, "Registration failed") };
    }
  };

  const verifyEmail = async (email, otp) => {
    try {
      const res = await authAPI.verifyEmail({ email, otp });
      setToken(authAPI.getToken());
      const user = res.data?.user || (await refreshProfile());
      setCurrentUser(user);
      return { ok: true, user };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err, "Verification failed") };
    }
  };

  const updateProfile = async (payload) => {
    try {
      const res = await authAPI.updateProfile(payload);
      setCurrentUser(res.data);
      return { ok: true, user: res.data };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err, "Failed to update profile") };
    }
  };

  const forgotPassword = async (email) => {
    try {
      const res = await authAPI.forgotPassword(email);
      return { ok: true, data: res.data };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err, "Failed to send OTP") };
    }
  };

  const changePassword = async (email, password, otp) => {
    try {
      const res = await authAPI.changePassword({ email, password, otp });
      return { ok: true, data: res.data };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err, "Password reset failed") };
    }
  };

  const logout = () => {
    authAPI.logout();
    setToken(null);
    setCurrentUser(null);
    navigate("/login");
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        token,
        login,
        logout,
        register,
        verifyEmail,
        refreshProfile,
        updateProfile,
        forgotPassword,
        changePassword,
      }}
    >
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
