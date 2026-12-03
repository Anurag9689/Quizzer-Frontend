import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';

import Home from '@/pages/Home.jsx';
import { AuthProvider } from '@/contexts/AuthContext';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          {/* <Route path="/server-config" element={<ServerConfig />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/dashboard" element={<Dashboard />} /> */}
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
