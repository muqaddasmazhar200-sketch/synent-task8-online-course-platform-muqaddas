import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../api.js";
import CourseCard from "../components/CourseCard.jsx";

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);

  // Filters
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("newest");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load the category list once
  useEffect(() => {
    api
      .get("/courses/categories")
      .then((res) => setCategories(res.data))
      .catch(() => {}); // the filter still works without it
  }, []);

  // Wait until the user stops typing for 400ms before searching
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Load courses every time a filter changes
  useEffect(() => {
    let cancelled = false; // ignore old responses if filters changed again
    setLoading(true);
    setError("");

    const params = {};
    if (debouncedSearch) params.search = debouncedSearch;
    if (category !== "All") params.category = category;
    if (maxPrice) params.maxPrice = maxPrice;
    if (sort !== "newest") params.sort = sort;

    api
      .get("/courses", { params })
      .then((res) => {
        if (!cancelled) setCourses(res.data);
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
  }, [debouncedSearch, category, maxPrice, sort]);

  const clearFilters = () => {
    setSearch("");
    setCategory("All");
    setMaxPrice("");
    setSort("newest");
  };

  const hasFilters =
    search || category !== "All" || maxPrice || sort !== "newest";

  return (
    <div className="container page">
      <div className="page-head">
        <h1>All courses</h1>
        <p className="muted">Pick a course and start learning today.</p>
      </div>

      {/* Search and filters */}
      <div className="filters card">
        <input
          type="search"
          className="input filter-search"
          placeholder="Search courses..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search courses"
        />

        <select
          className="input"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Category"
        >
          <option value="All">All categories</option>
          {categories.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <select
          className="input"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          aria-label="Price"
        >
          <option value="">Any price</option>
          <option value="1000">Up to Rs. 1,000</option>
          <option value="2500">Up to Rs. 2,500</option>
          <option value="5000">Up to Rs. 5,000</option>
        </select>

        <select
          className="input"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort"
        >
          <option value="newest">Newest first</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
      </div>

      {/* Results */}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="center-text">Loading courses...</p>
      ) : courses.length === 0 ? (
        <div className="center-text">
          <p>No courses found.</p>
          {hasFilters && (
            <button className="btn btn-outline btn-small" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="muted result-count">
            {courses.length} {courses.length === 1 ? "course" : "courses"} found
          </p>
          <div className="course-grid">
            {courses.map((course) => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}