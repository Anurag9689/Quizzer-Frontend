import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from "@/services/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Check for existing session on initial load
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = authAPI.getToken();
        if (token) {
            const response = await authAPI.getProfile();
            if (response.status < 400) {
              setCurrentUser(response.data);
            }
        }
      } catch (err) {
        console.log("err: ", err);
        setCurrentUser(null);
      } finally {
        setLoading(false);
      }
    };
    
    checkAuth();
  }, []);

  // Login function
  const login = async (email, password) => {
    try {
      setLoading(true);
      const response = await authAPI.login(email, password);
      if (response < 400){
        const userProfileResponse = await authAPI.getProfile();
        setCurrentUser(userProfileResponse.data);
      }
      navigate(`/${currentUser['user_type']}/dashboard`);
      return true;
    } catch (err) {
      setError(err.message || 'Login failed');
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    try {
      authAPI.logout();
      setCurrentUser(null);
      navigate('/login');
    } catch (err) {
      setError(err.message || 'Logout failed');
    }
  };

  // Register function
  const register = async (userData) => {
    try {
      setLoading(true);
      const response = await authAPI.register(userData['email'], userData['password'], userData['role'], userData['admin_key']);
      if (response < 400){
        const userProfileResponse = await authAPI.getProfile();
        setCurrentUser(userProfileResponse.data);
      }
      navigate(`/${currentUser['user_type']}/dashboard`);
      return true;
    } catch (err) {
      setError(err.message || 'Registration failed');
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Password reset functions
  const forgotPassword = async (email) => {
    try {
      await authAPI.forgotPassword(email);
      return true;
    } catch (err) {
      setError(err.message || 'Password reset failed');
      return false;
    }
  };

  const changePassword = async (email, newPassword, otp) => {
    try {
      await authAPI.changePassword(email, newPassword, otp);
      return true;
    } catch (err) {
      setError(err.message || 'Password reset failed');
      return false;
    }
  };

  const token = authAPI.getToken();

  const value = {
    currentUser,
    loading,
    error,
    token,
    login,
    logout,
    register,
    forgotPassword,
    changePassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}