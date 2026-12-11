import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import api, { getErrorMessage } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { formatPrice, courseStats } from "../utils.js";
import PaymentModal from "../components/PaymentModal.jsx";

// Load the Razorpay checkout script (only needed in real Razorpay mode)
const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function CourseDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [enrolled, setEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [order, setOrder] = useState(null); // test payment popup data
  const [starting, setStarting] = useState(false);
  const [enrollError, setEnrollError] = useState("");

  // Load the course
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .get(`/courses/${id}`)
      .then((res) => {
        if (!cancelled) setCourse(res.data);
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
  }, [id]);

  // If the user is logged in, check if already enrolled in this course
  useEffect(() => {
    if (!user) {
      setEnrolled(false);
      return;
    }

    let cancelled = false;
    api
      .get("/enrollments/my")
      .then((res) => {
        if (!cancelled) {
          setEnrolled(res.data.some((item) => item.course._id === id));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [user, id]);

  // Called after a successful payment (or a free enrollment)
  const onEnrolled = () => {
    setOrder(null);
    setEnrolled(true);
    navigate("/my-learning", { state: { justEnrolled: course.title } });
  };

  // Open the real Razorpay popup
  const openRazorpay = async (data) => {
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      setEnrollError("Could not load the payment window. Check your internet.");
      return;
    }

    const rzp = new window.Razorpay({
      key: data.keyId,
      amount: data.amount,
      currency: data.currency,
      name: "Course Platform",
      description: data.courseTitle,
      order_id: data.orderId,
      prefill: { name: user.name, email: user.email },
      theme: { color: "#1b7f86" },
      handler: async (response) => {
        try {
          await api.post("/payments/verify", response);
          onEnrolled();
        } catch (err) {
          setEnrollError(getErrorMessage(err));
        }
      },
    });
    rzp.open();
  };

  // "Enroll Now" button
  const handleEnroll = async () => {
    if (!user) {
      navigate("/login", { state: { from: { pathname: `/courses/${id}` } } });
      return;
    }

    setEnrollError("");
    setStarting(true);

    try {
      const res = await api.post("/payments/create-order", {
        courseId: course._id,
      });
      const data = res.data;

      if (data.free) {
        onEnrolled(); // free course: already enrolled by the server
      } else if (data.mock) {
        setOrder(data); // open the test payment popup
      } else {
        await openRazorpay(data); // real Razorpay
      }
    } catch (err) {
      setEnrollError(getErrorMessage(err));
    } finally {
      setStarting(false);
    }
  };

  if (loading) return <p className="center-text">Loading course...</p>;

  if (error || !course) {
    return (
      <div className="container page">
        <div className="alert alert-error">{error || "Course not found"}</div>
        <Link to="/" className="btn btn-outline">
          Back to courses
        </Link>
      </div>
    );
  }

  const stats = courseStats(course);

  return (
    <div className="container page">
      <Link to="/" className="back-link">
        ← All courses
      </Link>

      <div className="details-layout">
        {/* Left: information and modules */}
        <div>
          <span className="badge">{course.category}</span>
          <h1 className="details-title">{course.title}</h1>
          <p className="details-desc">{course.description}</p>

          <p className="muted details-stats">
            {stats.modules} modules · {stats.lessons} lessons · {stats.minutes} min
          </p>

          <h2 className="section-title">Course content</h2>

          {course.modules.length === 0 ? (
            <p className="muted">Content will be added soon.</p>
          ) : (
            <div className="modules">
              {course.modules.map((mod, index) => (
                <details key={mod._id} className="module card" open={index === 0}>
                  <summary>
                    <span>{mod.title}</span>
                    <span className="muted">{mod.lessons.length} lessons</span>
                  </summary>

                  <ul className="lesson-list">
                    {mod.lessons.map((lesson) => (
                      <li key={lesson._id}>
                        <span>{lesson.title}</span>
                        <span className="muted">{lesson.duration} min</span>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          )}
        </div>

        {/* Right: price and enroll button */}
        <aside className="enroll-box card">
          <p className="enroll-price">{formatPrice(course.price)}</p>

          {enrollError && <div className="alert alert-error">{enrollError}</div>}

          {enrolled ? (
            <Link to={`/learn/${course._id}`} className="btn btn-block">
              Go to course
            </Link>
          ) : (
            <button
              className="btn btn-block"
              onClick={handleEnroll}
              disabled={starting}
            >
              {starting
                ? "Please wait..."
                : course.price === 0
                ? "Enroll for free"
                : "Enroll Now"}
            </button>
          )}

          <ul className="enroll-list muted">
            <li>{stats.lessons} video lessons</li>
            <li>{stats.minutes} minutes of content</li>
            <li>Track your progress</li>
            <li>Access any time</li>
          </ul>
        </aside>
      </div>

      {order && (
        <PaymentModal
          order={order}
          onSuccess={onEnrolled}
          onClose={() => setOrder(null)}
        />
      )}
    </div>
  );
}