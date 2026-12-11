import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import api, { getErrorMessage } from "../api.js";

export default function MyLearning() {
  const location = useLocation();
  const justEnrolled = location.state?.justEnrolled;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/enrollments/my")
      .then((res) => setItems(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="container page">
      <div className="page-head">
        <h1>My learning</h1>
        <p className="muted">Your enrolled courses and your progress.</p>
      </div>

      {justEnrolled && (
        <div className="alert alert-success">
          Payment successful! You are now enrolled in "{justEnrolled}".
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="center-text">Loading...</p>
      ) : items.length === 0 ? (
        <div className="center-text">
          <p>You have not enrolled in any course yet.</p>
          <Link to="/" className="btn btn-small">
            Browse courses
          </Link>
        </div>
      ) : (
        <div className="course-grid">
          {items.map((item) => (
            <div key={item._id} className="card learn-card">
              <span className="badge">{item.course.category}</span>
              <h3>{item.course.title}</h3>

              <div className="progress-info">
                <span className="muted">
                  {item.progress.completedCount} of {item.progress.totalLessons} lessons
                </span>
                <strong>{item.progress.percent}%</strong>
              </div>

              <div
                className="progress-bar"
                role="progressbar"
                aria-valuenow={item.progress.percent}
                aria-valuemin="0"
                aria-valuemax="100"
              >
                <div
                  className="progress-fill"
                  style={{ width: `${item.progress.percent}%` }}
                />
              </div>

              <Link to={`/learn/${item.course._id}`} className="btn btn-block">
                {item.progress.percent === 0 ? "Start learning" : "Continue"}
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}