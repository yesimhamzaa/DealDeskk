import { Routes, Route, Navigate, Link } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Alerts from "./components/Alerts.jsx";

// Wrapper: only lets logged-in users see the page, otherwise go to /login.
function Private({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center">Loading...</p>;
  return user ? children : <Navigate to="/login" />;
}

export default function App() {
  const { user, logout } = useAuth();

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand"><span className="logo">D</span> DealDesk</Link>
        {user && (
          <span className="who">
            <span>{user.name} <span className="muted-light">· {user.agency} · {user.role}</span></span>
            <button className="btn btn-light" onClick={logout}>Log out</button>
          </span>
        )}
      </header>

      {user && <Alerts />}

      <main className="container">
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/" element={<Private><Dashboard /></Private>} />
        </Routes>
      </main>
    </>
  );
}
