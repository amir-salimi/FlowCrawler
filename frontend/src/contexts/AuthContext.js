import React, { createContext, useContext, useState, useEffect } from 'react';
import { useApi } from './ApiContext';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);
  const api = useApi();

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('token');
      if (storedToken && api) {
        try {
          // Verify token and get user info
          const response = await api.get('/auth/profile/', {
            headers: { Authorization: `Token ${storedToken}` }
          });
          setUser(response.data.user);
          setToken(storedToken);
        } catch (error) {
          // Token is invalid, clear it
          localStorage.removeItem('token');
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };

    // Only initialize auth if api is available
    if (api) {
      initAuth();
    } else {
      setLoading(false);
    }
  }, [api]);

  const login = async (username, password) => {
    if (!api) {
      return { success: false, error: 'API not available' };
    }

    try {
      const response = await api.post('/auth/login/', { username, password });
      const { user: userData, token: userToken } = response.data;
      
      localStorage.setItem('token', userToken);
      setToken(userToken);
      setUser(userData);
      
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.non_field_errors?.[0] || 
               error.response?.data?.error || 
               'Login failed' 
      };
    }
  };

  const register = async (userData) => {
    if (!api) {
      return { success: false, errors: { non_field_errors: ['API not available'] } };
    }

    try {
      const response = await api.post('/auth/register/', userData);
      const { user: newUser, token: userToken } = response.data;
      
      localStorage.setItem('token', userToken);
      setToken(userToken);
      setUser(newUser);
      
      return { success: true };
    } catch (error) {
      const errors = error.response?.data || {};
      return { 
        success: false, 
        errors 
      };
    }
  };

  const logout = async () => {
    try {
      if (token && api) {
        await api.post('/auth/logout/', {}, {
          headers: { Authorization: `Token ${token}` }
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
    }
  };

  const isAuthenticated = () => {
    return !!token && !!user;
  };

  const value = {
    user,
    token,
    loading,
    login,
    register,
    logout,
    isAuthenticated
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 