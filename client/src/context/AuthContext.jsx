import { createContext, useState, useEffect, useContext } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  // Start as null so ProtectedRoute knows we haven't read localStorage yet.
  // The hydrated flag gates all redirect logic — never redirect before hydrated = true.
  const [token, setToken] = useState(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Read the stored token synchronously on first mount, then mark as hydrated.
    // This runs after the first paint, so ProtectedRoute will show a spinner
    // for exactly one render cycle instead of flashing a redirect to /login.
    const stored = localStorage.getItem('token');
    if (stored) setToken(stored);
    setHydrated(true);

    // Keep token state in sync when another tab logs in/out
    const handleStorageChange = () => {
      setToken(localStorage.getItem('token'));
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const login = (newToken) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{ token, login, logout, isAuthenticated: !!token, hydrated }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
