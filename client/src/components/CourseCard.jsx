import { useState } from "react";
import { Link } from "react-router";
import { formatPrice, courseStats } from "../utils.js";

export default function CourseCard({ course }) {
  const stats = courseStats(course);

  // If the thumbnail link is broken, show the letter box instead
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = course.thumbnail && !imageFailed;

  return (
    <Link to={`/courses/${course._id}`} className="course-card card">
      {showImage ? (
        <img
          src={course.thumbnail}
          alt={course.title}
          className="course-thumb"
          onError={() => setImageFailed(true)}
        />
      ) : (
        // No image: show the first letter of the title instead
        <div className="course-thumb course-thumb-empty">
          {course.title.charAt(0).toUpperCase()}
        </div>
      )}

      <div className="course-body">
        <span className="badge">{course.category}</span>
        <h3>{course.title}</h3>
        <p className="muted course-desc">{course.description}</p>

        <div className="course-footer">
          <span className="muted">{stats.lessons} lessons</span>
          <strong className="price">{formatPrice(course.price)}</strong>
        </div>
      </div>
    </Link>
  );
}