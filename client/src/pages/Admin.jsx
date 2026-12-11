import { useEffect, useState } from "react";
import { Link } from "react-router";
import api, { getErrorMessage } from "../api.js";
import { formatPrice, courseStats } from "../utils.js";

const formatDate = (date) => new Date(date).toLocaleDateString();

// ---------- Courses tab ----------
function CoursesTab() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/admin/courses")
      .then((res) => setCourses(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (course) => {
    const sure = window.confirm(
      `Delete "${course.title}"? Enrollments of this course will be deleted too.`
    );
    if (!sure) return;

    try {
      await api.delete(`/admin/courses/${course._id}`);
      setCourses((list) => list.filter((c) => c._id !== course._id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <p className="center-text">Loading...</p>;

  return (
    <>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="tab-head">
        <p className="muted">{courses.length} courses</p>
        <Link to="/admin/courses/new" className="btn btn-small">
          + Add course
        </Link>
      </div>

      {courses.length === 0 ? (
        <p className="center-text">No courses yet. Add your first course.</p>
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Price</th>
                <th>Modules</th>
                <th>Lessons</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {courses.map((course) => {
                const stats = courseStats(course);
                return (
                  <tr key={course._id}>
                    <td>{course.title}</td>
                    <td>{course.category}</td>
                    <td>{formatPrice(course.price)}</td>
                    <td>{stats.modules}</td>
                    <td>{stats.lessons}</td>
                    <td className="row-actions">
                      <Link
                        to={`/admin/courses/${course._id}`}
                        className="btn btn-outline btn-small"
                      >
                        Edit
                      </Link>
                      <button
                        className="btn btn-danger btn-small"
                        onClick={() => handleDelete(course)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

// ---------- Users tab ----------
function UsersTab() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/admin/users")
      .then((res) => setUsers(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="center-text">Loading...</p>;

  return (
    <>
      {error && <div className="alert alert-error">{error}</div>}
      <p className="muted tab-head">{users.length} users</p>

      <div className="table-wrap card">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Email verified</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <span className={u.role === "admin" ? "badge" : "muted"}>{u.role}</span>
                </td>
                <td>{u.isVerified ? "Yes" : "No"}</td>
                <td>{formatDate(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ---------- Enrollments tab ----------
function EnrollmentsTab() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/admin/enrollments")
      .then((res) => setItems(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="center-text">Loading...</p>;

  return (
    <>
      {error && <div className="alert alert-error">{error}</div>}
      <p className="muted tab-head">{items.length} enrollments</p>

      {items.length === 0 ? (
        <p className="center-text">No enrollments yet.</p>
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead>
              <tr>
                <th>User</th>
                <th>Course</th>
                <th>Amount</th>
                <th>Payment</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item._id}>
                  <td>
                    {item.user ? (
                      <>
                        {item.user.name}
                        <br />
                        <span className="muted">{item.user.email}</span>
                      </>
                    ) : (
                      <span className="muted">Deleted user</span>
                    )}
                  </td>
                  <td>{item.course ? item.course.title : "Deleted course"}</td>
                  <td>
                    {item.payment
                      ? formatPrice(item.payment.amount)
                      : item.course
                      ? formatPrice(item.course.price)
                      : "-"}
                  </td>
                  <td>{item.payment ? item.payment.status : "free"}</td>
                  <td>{formatDate(item.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

// ---------- Admin page ----------
export default function Admin() {
  const [tab, setTab] = useState("courses");

  return (
    <div className="container page">
      <div className="page-head">
        <h1>Admin panel</h1>
        <p className="muted">Manage courses, users and enrollments.</p>
      </div>

      <div className="tabs" role="tablist">
        {["courses", "users", "enrollments"].map((name) => (
          <button
            key={name}
            role="tab"
            aria-selected={tab === name}
            className={`tab${tab === name ? " active" : ""}`}
            onClick={() => setTab(name)}
          >
            {name.charAt(0).toUpperCase() + name.slice(1)}
          </button>
        ))}
      </div>

      {tab === "courses" && <CoursesTab />}
      {tab === "users" && <UsersTab />}
      {tab === "enrollments" && <EnrollmentsTab />}
    </div>
  );
}