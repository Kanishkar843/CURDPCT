import { createContext, useContext, useState, useEffect } from 'react';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [notice, setNotice] = useState('');
  function logout(message = '') {
    setSession(null);
    setNotice(message);
  }
  function login(value) {
    setSession(value);
    setNotice('');
  }
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(
      () => logout('Your session expired. Please log in again.'),
      60 * 60 * 1000,
    );
    return () => clearTimeout(timer);
  }, [session]);
  return (
    <AuthContext.Provider value={{ session, login, logout, notice }}>
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
