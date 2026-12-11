import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import api, { getErrorMessage } from "../api.js";

const emptyForm = {
  title: "",
  description: "",
  price: "",
  category: "",
  thumbnail: "",
};

const toForm = (course) => ({
  title: course.title,
  description: course.description,
  price: String(course.price),
  category: course.category,
  thumbnail: course.thumbnail || "",
});

// ---------- One lesson row (view and edit) ----------
function LessonRow({ lesson, busy, onSave, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    title: lesson.title,
    videoUrl: lesson.videoUrl,
    duration: lesson.duration,
  });

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async () => {
    const ok = await onSave(lesson._id, form);
    if (ok) setEditing(false);
  };

  if (!editing) {
    return (
      <li className="admin-lesson">
        <div className="admin-lesson-info">
          <strong>{lesson.title}</strong>
          <span className="muted admin-url">{lesson.videoUrl}</span>
        </div>
        <span className="muted">{lesson.duration} min</span>
        <div className="row-actions">
          <button className="btn btn-outline btn-small" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button
            className="btn btn-danger btn-small"
            onClick={() => onDelete(lesson._id, lesson.title)}
            disabled={busy}
          >
            Delete
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="admin-lesson admin-lesson-edit">
      <input className="input" name="title" value={form.title} onChange={change} placeholder="Lesson title" />
      <input className="input" name="videoUrl" value={form.videoUrl} onChange={change} placeholder="Video URL" />
      <input className="input" name="duration" type="number" min="0" value={form.duration} onChange={change} placeholder="Minutes" />
      <div className="row-actions">
        <button className="btn btn-small" onClick={save} disabled={busy}>
          Save
        </button>
        <button className="btn btn-outline btn-small" onClick={() => setEditing(false)}>
          Cancel
        </button>
      </div>
    </li>
  );
}

// ---------- Form to add a new lesson to a module ----------
function AddLessonForm({ moduleId, busy, onAdd }) {
  const [form, setForm] = useState({ title: "", videoUrl: "", duration: "" });

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const ok = await onAdd(moduleId, form);
    if (ok) setForm({ title: "", videoUrl: "", duration: "" });
  };

  return (
    <form className="admin-lesson admin-lesson-edit" onSubmit={submit}>
      <input className="input" name="title" value={form.title} onChange={change} placeholder="New lesson title" required />
      <input className="input" name="videoUrl" value={form.videoUrl} onChange={change} placeholder="Video URL (YouTube or .mp4)" required />
      <input className="input" name="duration" type="number" min="0" value={form.duration} onChange={change} placeholder="Minutes" />
      <button className="btn btn-small" disabled={busy}>
        + Add lesson
      </button>
    </form>
  );
}

// ---------- One module (title and its lessons) ----------
function ModuleBox({ mod, busy, actions }) {
  const [title, setTitle] = useState(mod.title);

  return (
    <div className="admin-module card">
      <div className="admin-module-head">
        <input
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Module title"
        />
        <button
          className="btn btn-outline btn-small"
          onClick={() => actions.renameModule(mod._id, title)}
          disabled={busy || !title.trim() || title === mod.title}
        >
          Save title
        </button>
        <button
          className="btn btn-danger btn-small"
          onClick={() => actions.deleteModule(mod._id, mod.title)}
          disabled={busy}
        >
          Delete module
        </button>
      </div>

      <ul>
        {mod.lessons.map((lesson) => (
          <LessonRow
            key={lesson._id}
            lesson={lesson}
            busy={busy}
            onSave={(lessonId, data) => actions.saveLesson(mod._id, lessonId, data)}
            onDelete={(lessonId, name) => actions.deleteLesson(mod._id, lessonId, name)}
          />
        ))}
      </ul>

      <AddLessonForm moduleId={mod._id} busy={busy} onAdd={actions.addLesson} />
    </div>
  );
}

// ---------- Page ----------
export default function AdminCourseEdit() {
  const { id } = useParams(); // no id on /admin/courses/new
  const navigate = useNavigate();
  const location = useLocation();
  const isNew = !id;

  const [course, setCourse] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [moduleTitle, setModuleTitle] = useState("");

  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(
    location.state?.created ? "Course created. Now add modules and lessons below." : ""
  );

  // Load the course when editing
  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    setLoading(true);

    api
      .get(`/admin/courses/${id}`)
      .then((res) => {
        if (cancelled) return;
        setCourse(res.data);
        setForm(toForm(res.data));
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Save the course details (create or update)
  const saveCourse = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!form.title.trim() || !form.description.trim() || form.price === "") {
      return setError("Title, description and price are required");
    }

    const body = {
      title: form.title.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      category: form.category.trim(),
      thumbnail: form.thumbnail.trim(),
    };

    setBusy(true);
    try {
      if (isNew) {
        const res = await api.post("/admin/courses", body);
        navigate(`/admin/courses/${res.data._id}`, {
          replace: true,
          state: { created: true },
        });
      } else {
        const res = await api.put(`/admin/courses/${id}`, body);
        setCourse(res.data);
        setMessage("Course saved.");
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // Runs a module or lesson request. The server sends back the full course,
  // so we just replace the course in state. Returns true on success.
  const run = async (request, successMessage) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await request();
      setCourse(res.data);
      if (successMessage) setMessage(successMessage);
      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const base = `/admin/courses/${id}`;

  const actions = {
    renameModule: (moduleId, title) =>
      run(() => api.put(`${base}/modules/${moduleId}`, { title: title.trim() }), "Module saved."),

    deleteModule: (moduleId, name) => {
      if (!window.confirm(`Delete the module "${name}" and all its lessons?`)) return;
      return run(() => api.delete(`${base}/modules/${moduleId}`), "Module deleted.");
    },

    addLesson: (moduleId, data) =>
      run(
        () =>
          api.post(`${base}/modules/${moduleId}/lessons`, {
            title: data.title.trim(),
            videoUrl: data.videoUrl.trim(),
            duration: Number(data.duration) || 0,
          }),
        "Lesson added."
      ),

    saveLesson: (moduleId, lessonId, data) =>
      run(
        () =>
          api.put(`${base}/modules/${moduleId}/lessons/${lessonId}`, {
            title: data.title.trim(),
            videoUrl: data.videoUrl.trim(),
            duration: Number(data.duration) || 0,
          }),
        "Lesson saved."
      ),

    deleteLesson: (moduleId, lessonId, name) => {
      if (!window.confirm(`Delete the lesson "${name}"?`)) return;
      return run(() => api.delete(`${base}/modules/${moduleId}/lessons/${lessonId}`), "Lesson deleted.");
    },
  };

  const addModule = async (e) => {
    e.preventDefault();
    if (!moduleTitle.trim()) return;
    const ok = await run(
      () => api.post(`${base}/modules`, { title: moduleTitle.trim() }),
      "Module added."
    );
    if (ok) setModuleTitle("");
  };

  if (loading) return <p className="center-text">Loading...</p>;

  // Editing a course that could not be loaded
  if (!isNew && !course) {
    return (
      <div className="container page">
        <div className="alert alert-error">{error || "Course not found"}</div>
        <Link to="/admin" className="btn btn-outline">
          Back to admin panel
        </Link>
      </div>
    );
  }

  return (
    <div className="container page">
      <Link to="/admin" className="back-link">
        ← Admin panel
      </Link>

      <h1 className="admin-title">{isNew ? "Add a new course" : "Edit course"}</h1>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {/* Course details */}
      <form className="card admin-form" onSubmit={saveCourse}>
        <div className="form-group">
          <label htmlFor="title">Title</label>
          <input id="title" name="title" className="input" value={form.title} onChange={change} required />
        </div>

        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            className="input"
            rows="4"
            value={form.description}
            onChange={change}
            required
          />
        </div>

        <div className="admin-form-row">
          <div className="form-group">
            <label htmlFor="price">Price (Rs.) - use 0 for a free course</label>
            <input id="price" name="price" type="number" min="0" className="input" value={form.price} onChange={change} required />
          </div>

          <div className="form-group">
            <label htmlFor="category">Category</label>
            <input id="category" name="category" className="input" value={form.category} onChange={change} placeholder="Web Development" />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="thumbnail">Thumbnail image URL (optional)</label>
          <input id="thumbnail" name="thumbnail" className="input" value={form.thumbnail} onChange={change} placeholder="https://..." />
        </div>

        <button className="btn" disabled={busy}>
          {busy ? "Saving..." : isNew ? "Create course" : "Save changes"}
        </button>
      </form>

      {/* Modules and lessons (after the course exists) */}
      {isNew ? (
        <p className="muted admin-note">
          After you create the course, you can add modules and lessons here.
        </p>
      ) : (
        <>
          <h2 className="section-title admin-section">Modules and lessons</h2>

          {course.modules.length === 0 && (
            <p className="muted">No modules yet. Add the first one below.</p>
          )}

          {course.modules.map((mod) => (
            <ModuleBox key={mod._id} mod={mod} busy={busy} actions={actions} />
          ))}

          <form className="admin-add-module" onSubmit={addModule}>
            <input
              className="input"
              value={moduleTitle}
              onChange={(e) => setModuleTitle(e.target.value)}
              placeholder="New module title"
              aria-label="New module title"
            />
            <button className="btn" disabled={busy || !moduleTitle.trim()}>
              + Add module
            </button>
          </form>
        </>
      )}
    </div>
  );
}