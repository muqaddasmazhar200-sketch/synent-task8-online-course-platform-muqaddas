import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import api, { getErrorMessage } from "../api.js";

// Decide how to play a video link: YouTube (iframe) or a direct file (<video>)
const getVideo = (url) => {
  try {
    const u = new URL(url);
    const host = u.hostname.replace("www.", "");
    let id = null;

    if (host === "youtu.be") {
      id = u.pathname.slice(1);
    } else if (host === "youtube.com" || host === "m.youtube.com") {
      if (u.pathname === "/watch") id = u.searchParams.get("v");
      else if (u.pathname.startsWith("/embed/")) id = u.pathname.split("/")[2];
    }

    if (id) {
      return { type: "youtube", src: `https://www.youtube.com/embed/${id}` };
    }
  } catch {
    // Not a valid URL: treat it as a plain file link below
  }
  return { type: "file", src: url };
};

export default function LearnPage() {
  const { courseId } = useParams();

  const [course, setCourse] = useState(null);
  const [completed, setCompleted] = useState([]); // ids of completed lessons
  const [progress, setProgress] = useState({ totalLessons: 0, completedCount: 0, percent: 0 });
  const [activeId, setActiveId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Load the course (the server sends video links only to enrolled users)
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .get(`/enrollments/${courseId}`)
      .then((res) => {
        if (cancelled) return;
        setCourse(res.data.course);
        setCompleted(res.data.completedLessons);
        setProgress(res.data.progress);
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
  }, [courseId]);

  // One flat list of all lessons, in order
  const lessons = useMemo(() => {
    if (!course) return [];
    return course.modules.flatMap((mod) =>
      mod.lessons.map((lesson) => ({ ...lesson, moduleTitle: mod.title }))
    );
  }, [course]);

 
   // Which lesson is open: the one the user clicked, or else the first
  // lesson that is not completed yet (calculated, so it is never null)
  const activeIndex = useMemo(() => {
    if (lessons.length === 0) return -1;

    const clicked = lessons.findIndex((l) => l._id === activeId);
    if (clicked >= 0) return clicked;

    const firstOpen = lessons.findIndex((l) => !completed.includes(l._id));
    return firstOpen >= 0 ? firstOpen : 0;
  }, [lessons, activeId, completed]);

  const active = activeIndex >= 0 ? lessons[activeIndex] : null;
  const isDone = active ? completed.includes(active._id) : false;

  // Mark the current lesson as completed (or undo it)
    const toggleComplete = async () => {
    if (!active) return;
    setActiveId(active._id); // stay on this lesson after completing it
    setSaving(true);
    setSaveError("");

    try {
      const res = await api.post(
        `/enrollments/${courseId}/lessons/${active._id}/toggle`
      );
      setCompleted(res.data.completedLessons);
      setProgress(res.data.progress);
    } catch (err) {
      setSaveError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const goTo = (index) => {
    if (index >= 0 && index < lessons.length) {
      setActiveId(lessons[index]._id);
      setSaveError("");
    }
  };

  if (loading) return <p className="center-text">Loading course...</p>;

  if (error || !course) {
    return (
      <div className="container page">
        <div className="alert alert-error">{error || "Course not found"}</div>
        <Link to={`/courses/${courseId}`} className="btn btn-outline">
          View course details
        </Link>
      </div>
    );
  }

  const video = active ? getVideo(active.videoUrl) : null;

  return (
    <div className="container page">
      <Link to="/my-learning" className="back-link">
        ← My learning
      </Link>

      {/* Course title and overall progress */}
      <div className="learn-head">
        <h1>{course.title}</h1>
        <div className="learn-progress">
          <div className="progress-info">
            <span className="muted">
              {progress.completedCount} of {progress.totalLessons} lessons completed
            </span>
            <strong>{progress.percent}%</strong>
          </div>
          <div
            className="progress-bar"
            role="progressbar"
            aria-valuenow={progress.percent}
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div className="progress-fill" style={{ width: `${progress.percent}%` }} />
          </div>
        </div>
      </div>

      {lessons.length === 0 ? (
        <p className="muted">No lessons have been added to this course yet.</p>
      ) : (
        <div className="learn-layout">
          {/* Left: video and controls */}
          <div>
            <div className="video-wrap">
              {video.type === "youtube" ? (
                <iframe
                  key={active._id}
                  src={video.src}
                  title={active.title}
                  allow="accelerometer; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video key={active._id} src={video.src} controls>
                  Your browser does not support video.
                </video>
              )}
            </div>

            <div className="lesson-info">
              <p className="muted">{active.moduleTitle}</p>
              <h2>{active.title}</h2>
            </div>

            {saveError && <div className="alert alert-error">{saveError}</div>}

            <div className="lesson-actions">
              <button
                className={isDone ? "btn btn-outline" : "btn"}
                onClick={toggleComplete}
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : isDone
                  ? "✓ Completed (click to undo)"
                  : "Mark as completed"}
              </button>

              <div className="lesson-nav">
                <button
                  className="btn btn-outline"
                  onClick={() => goTo(activeIndex - 1)}
                  disabled={activeIndex <= 0}
                >
                  Previous
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => goTo(activeIndex + 1)}
                  disabled={activeIndex >= lessons.length - 1}
                >
                  Next lesson
                </button>
              </div>
            </div>

            {progress.percent === 100 && (
              <div className="alert alert-success">
                Congratulations! You completed this course. 🎉
              </div>
            )}
          </div>

          {/* Right: modules and lessons */}
          <aside className="playlist card">
            <h3>Course content</h3>

            {course.modules.map((mod) => (
              <details key={mod._id} className="playlist-module" open>
                <summary>{mod.title}</summary>

                <ul>
                  {mod.lessons.map((lesson) => {
                    const done = completed.includes(lesson._id);
                    const current = lesson._id === activeId;

                    return (
                      <li key={lesson._id}>
                        <button
                          className={`playlist-item${current ? " current" : ""}`}
                          onClick={() => {
                            setActiveId(lesson._id);
                            setSaveError("");
                          }}
                          aria-current={current ? "true" : undefined}
                        >
                          <span className={`tick${done ? " done" : ""}`}>
                            {done ? "✓" : ""}
                          </span>
                          <span className="playlist-title">{lesson.title}</span>
                          <span className="muted">{lesson.duration} min</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </details>
            ))}
          </aside>
        </div>
      )}
    </div>
  );
}