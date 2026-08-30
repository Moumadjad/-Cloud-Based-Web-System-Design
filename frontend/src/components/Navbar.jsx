import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        StudyBridge
      </Link>
      <div className="nav-links">
        <Link to="/find-tutors">Find a Tutor</Link>
        {user && <Link to="/become-tutor">Become a Tutor</Link>}
        {user && <Link to="/dashboard">Dashboard</Link>}
        {user ? (
          <>
            <span className="nav-user">Hi, {user.name}</span>
            <button className="btn-link" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register" className="btn-primary-sm">
              Sign up
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
