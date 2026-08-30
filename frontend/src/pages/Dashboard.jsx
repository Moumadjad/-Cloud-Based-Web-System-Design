import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";

const STATUS_LABEL = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export default function Dashboard() {
  const [tab, setTab] = useState("student");
  const [asStudent, setAsStudent] = useState([]);
  const [asTutor, setAsTutor] = useState([]);
  const [loading, setLoading] = useState(true);
  const { token } = useAuth();

  function refresh() {
    setLoading(true);
    api
      .mySessions(token)
      .then((data) => {
        setAsStudent(data.asStudent);
        setAsTutor(data.asTutor);
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleStatusChange(id, status) {
    await api.updateSessionStatus(token, id, status);
    refresh();
  }

  async function handleReview(id, rating, comment) {
    await api.leaveReview(token, id, { rating, comment });
    refresh();
  }

  return (
    <div className="page">
      <h1>Dashboard</h1>
      <div className="tabs">
        <button className={tab === "student" ? "tab active" : "tab"} onClick={() => setTab("student")}>
          My Learning ({asStudent.length})
        </button>
        <button className={tab === "tutor" ? "tab active" : "tab"} onClick={() => setTab("tutor")}>
          My Tutoring ({asTutor.length})
        </button>
      </div>

      {loading ? (
        <p>Loading sessions...</p>
      ) : tab === "student" ? (
        <SessionList
          sessions={asStudent}
          role="student"
          onStatusChange={handleStatusChange}
          onReview={handleReview}
        />
      ) : (
        <SessionList
          sessions={asTutor}
          role="tutor"
          onStatusChange={handleStatusChange}
          onReview={handleReview}
        />
      )}
    </div>
  );
}

function SessionList({ sessions, role, onStatusChange, onReview }) {
  if (sessions.length === 0) {
    return <p>Nothing here yet.</p>;
  }

  return (
    <div className="session-list">
      {sessions.map((s) => (
        <SessionCard key={s.id} session={s} role={role} onStatusChange={onStatusChange} onReview={onReview} />
      ))}
    </div>
  );
}

function SessionCard({ session, role, onStatusChange, onReview }) {
  const otherParty = role === "student" ? session.tutor.name : session.student.name;
  const when = new Date(session.proposedTime).toLocaleString();

  return (
    <div className="session-card">
      <div className="session-header">
        <strong>{session.subject.name}</strong>
        <span className={`status-badge status-${session.status.toLowerCase()}`}>
          {STATUS_LABEL[session.status]}
        </span>
      </div>
      <p>
        {role === "student" ? "Tutor" : "Student"}: {otherParty}
      </p>
      <p>When: {when}</p>
      {session.message && <p>Message: {session.message}</p>}

      <div className="session-actions">
        {role === "tutor" && session.status === "PENDING" && (
          <>
            <button className="btn-primary-sm" onClick={() => onStatusChange(session.id, "ACCEPTED")}>
              Accept
            </button>
            <button className="btn-secondary-sm" onClick={() => onStatusChange(session.id, "DECLINED")}>
              Decline
            </button>
          </>
        )}
        {role === "student" && session.status === "PENDING" && (
          <button className="btn-secondary-sm" onClick={() => onStatusChange(session.id, "CANCELLED")}>
            Cancel Request
          </button>
        )}
        {session.status === "ACCEPTED" && (
          <>
            <button className="btn-primary-sm" onClick={() => onStatusChange(session.id, "COMPLETED")}>
              Mark Completed
            </button>
            <button className="btn-secondary-sm" onClick={() => onStatusChange(session.id, "CANCELLED")}>
              Cancel
            </button>
          </>
        )}
      </div>

      {role === "student" && session.status === "COMPLETED" && !session.review && (
        <ReviewForm onSubmit={(rating, comment) => onReview(session.id, rating, comment)} />
      )}
      {session.review && (
        <p className="review-display">
          Your review: {"★".repeat(session.review.rating)} — {session.review.comment}
        </p>
      )}
    </div>
  );
}

function ReviewForm({ onSubmit }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit(rating, comment);
  }

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <label>
        Rating
        <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} star{n > 1 ? "s" : ""}
            </option>
          ))}
        </select>
      </label>
      <input
        placeholder="Leave a comment (optional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <button className="btn-primary-sm" type="submit">
        Submit Review
      </button>
    </form>
  );
}
