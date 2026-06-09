import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Walkthrough from './components/layout/Walkthrough';
import Studio from './pages/studio/Studio';
import Multitrack from './pages/multitrack/Multitrack';

// HashRouter (not BrowserRouter) so routing works when the built app is
// loaded from a file:// URL inside Electron.
export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Studio />} />
          <Route path="/recording" element={<Multitrack />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
      {/* First-launch step-through tour (once per device). */}
      <Walkthrough />
    </AuthProvider>
  );
}
