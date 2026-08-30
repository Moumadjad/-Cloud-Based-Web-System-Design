import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";

export default function FindTutors() {
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState("");
  const [tutorProfiles, setTutorProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTutor, setActiveTutor] = useState(null);
  const { user, token } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.subjects().then((data) => setSubjects(data.subjects));
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .tutors(subjectId || undefined)
      .then((data) => setTutorProfiles(data.tutorProfiles))
      .finally(() => setLoading(false));
  }, [subjectId]);

  function openRequestModal(profile) {
    if (!user) {
      navigate("/login");
      return;
    }
    setActiveTutor(profile);
  }

  return (
    <div className="page">
      <h1>Find a Tutor</h1>
      <div className="filter-row">
        <label>
          Subject
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">All subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <p>Loading tutors...</p>
      ) : tutorProfiles.length === 0 ? (
        <p>No tutors found for this subject yet. Be the first — become a tutor!</p>
      ) : (
        <div className="tutor-grid">
          {tutorProfiles.map((p) => (
            <div className="tutor-card" key={p.id}>
              <h3>{p.tutor.name}</h3>
              <span className="subject-badge">{p.subject.name}</span>
              <p>{p.description}</p>
              <div className="rating">
                {p.averageRating !== null
                  ? `★ ${p.averageRating} (${p.reviewCount} review${p.reviewCount === 1 ? "" : "s"})`
                  : "No reviews yet"}
              </div>
              <button className="btn-primary-sm" onClick={() => openRequestModal(p)}>
                Request a Session
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTutor && (
        <RequestSessionModal
          profile={activeTutor}
          token={token}
          onClose={() => setActiveTutor(null)}
        />
      )}
    </div>
  );
}

function RequestSessionModal({ profile, token, onClose }) {
  const [proposedTime, setProposedTime] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.createSession(token, {
        tutorId: profile.tutor.id,
        subjectId: profile.subject.id,
        proposedTime: new Date(proposedTime).toISOString(),
        message,
      });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <>
            <h2>Request sent!</h2>
            <p>{profile.tutor.name} will accept or decline it from their dashboard.</p>
            <button className="btn-primary" onClick={onClose}>
              Close
            </button>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <h2>
              Request a session with {profile.tutor.name} ({profile.subject.name})
            </h2>
            {error && <p className="form-error">{error}</p>}
            <label>
              Proposed time
              <input
                type="datetime-local"
                required
                value={proposedTime}
                onChange={(e) => setProposedTime(e.target.value)}
              />
            </label>
            <label>
              Message (optional)
              <textarea
                placeholder="What do you need help with?"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </label>
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? "Sending..." : "Send Request"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
