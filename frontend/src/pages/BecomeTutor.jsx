import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";

export default function BecomeTutor() {
  const [subjects, setSubjects] = useState([]);
  const [myProfiles, setMyProfiles] = useState([]);
  const [subjectId, setSubjectId] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { token } = useAuth();

  function refreshMine() {
    api.myTutorProfiles(token).then((data) => setMyProfiles(data.tutorProfiles));
  }

  useEffect(() => {
    api.subjects().then((data) => setSubjects(data.subjects));
    refreshMine();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.upsertTutorProfile(token, { subjectId: Number(subjectId), description });
      setSubjectId("");
      setDescription("");
      refreshMine();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    await api.deleteTutorProfile(token, id);
    refreshMine();
  }

  return (
    <div className="page">
      <h1>Become a Tutor</h1>
      <p>Add a subject you can teach. Students will be able to find and book you.</p>

      <form className="inline-form" onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <label>
          Subject
          <select required value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="" disabled>
              Choose a subject
            </option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Describe your experience
          <textarea
            required
            minLength={10}
            placeholder="e.g. I've tutored algebra and geometry for 2 years..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <button className="btn-primary" type="submit" disabled={submitting}>
          {submitting ? "Saving..." : "Save Tutor Profile"}
        </button>
      </form>

      <h2>Your tutor profiles</h2>
      {myProfiles.length === 0 ? (
        <p>You haven't added any subjects yet.</p>
      ) : (
        <ul className="profile-list">
          {myProfiles.map((p) => (
            <li key={p.id}>
              <strong>{p.subject.name}</strong> — {p.description}
              <button className="btn-link danger" onClick={() => handleDelete(p.id)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
