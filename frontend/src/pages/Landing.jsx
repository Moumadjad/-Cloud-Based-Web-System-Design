import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";

export default function Landing() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.stats().then(setStats).catch(() => {});
  }, []);

  return (
    <div className="landing">
      <section className="hero">
        <h1>Peer tutoring, without the price tag.</h1>
        <p>
          Millions of students fall behind not because they can't learn, but because they can't
          afford one-on-one help. StudyBridge connects students who need support in a subject with
          nearby peers who can already teach it — free, fast, and built for schools and communities
          with limited resources.
        </p>
        <div className="hero-actions">
          <Link to="/find-tutors" className="btn-primary">
            Find a Tutor
          </Link>
          <Link to="/register" className="btn-secondary">
            Join StudyBridge
          </Link>
        </div>
      </section>

      {stats && (
        <section className="stats-strip">
          <div className="stat">
            <strong>{stats.userCount}</strong>
            <span>Students &amp; Tutors</span>
          </div>
          <div className="stat">
            <strong>{stats.tutorProfileCount}</strong>
            <span>Tutor Profiles</span>
          </div>
          <div className="stat">
            <strong>{stats.completedSessions}</strong>
            <span>Sessions Completed</span>
          </div>
        </section>
      )}

      <section className="how-it-works">
        <h2>How it works</h2>
        <div className="steps">
          <div className="step">
            <span className="step-number">1</span>
            <h3>Find a peer tutor</h3>
            <p>Browse tutors by subject and read their profile before you request a session.</p>
          </div>
          <div className="step">
            <span className="step-number">2</span>
            <h3>Book a session</h3>
            <p>Propose a time and a short message describing what you need help with.</p>
          </div>
          <div className="step">
            <span className="step-number">3</span>
            <h3>Learn &amp; rate</h3>
            <p>After your session, leave a rating so the community knows who's a great tutor.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
