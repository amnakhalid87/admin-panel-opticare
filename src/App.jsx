import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Toaster } from 'react-hot-toast';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';

// Pages
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Staff } from './pages/Staff';
import { DutyShifts } from './pages/DutyShifts';
import { Patients } from './pages/Patients';
import { MedicalRecords } from './pages/MedicalRecords';
import { DischargeRequests } from './pages/DischargeRequests';
import { Beds } from './pages/Beds';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/staff" element={<Staff />} />
              <Route path="/duty-shifts" element={<DutyShifts />} />
              <Route path="/patients" element={<Patients />} />
              <Route path="/medical-records" element={<MedicalRecords />} />
              <Route path="/discharge-requests" element={<DischargeRequests />} />
              <Route path="/beds" element={<Beds />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
