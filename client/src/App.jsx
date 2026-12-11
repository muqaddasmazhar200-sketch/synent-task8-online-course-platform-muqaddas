import { Routes, Route } from "react-router";
import Navbar from "./components/Navbar.jsx";
import VerifyBanner from "./components/VerifyBanner.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";

import VerifyEmail from "./pages/VerifyEmail.jsx";
import Courses from "./pages/Courses.jsx";
import CourseDetails from "./pages/CourseDetails.jsx";
import MyLearning from "./pages/MyLearning.jsx";
import LearnPage from "./pages/LearnPage.jsx";
import Admin from "./pages/Admin.jsx";
import AdminCourseEdit from "./pages/AdminCourseEdit.jsx";

// Temporary page. Real pages will replace these in the next steps.
function Soon({ title }) {
  return (
    <div className="container page">
      <h1>{title}</h1>
      <p className="muted">This page will be built in the next step.</p>
    </div>
  );
}

export default function App() {
  return (
    <>
      <Navbar />
      <VerifyBanner />
      <main>
        <Routes>
          {/* Public pages */}
         <Route path="/" element={<Courses />} />
          <Route path="/courses/:id" element={<CourseDetails />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
                   <Route
            path="/verify-email"
            element={
              <ProtectedRoute>
                <VerifyEmail />
              </ProtectedRoute>
            }
          />

          {/* Logged in users only */}
                   <Route
            path="/my-learning"
            element={
              <ProtectedRoute>
                <MyLearning />
              </ProtectedRoute>
            }
          />
                  <Route
            path="/learn/:courseId"
            element={
              <ProtectedRoute>
                <LearnPage />
              </ProtectedRoute>
            }
          />

          {/* Admin only */}
                   <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <Admin />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/courses/new"
            element={
              <ProtectedRoute adminOnly>
                <AdminCourseEdit />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/courses/:id"
            element={
              <ProtectedRoute adminOnly>
                <AdminCourseEdit />
              </ProtectedRoute>
            }
          />
          {/* Any other URL */}
          <Route path="*" element={<Soon title="Page not found" />} />
        </Routes>
      </main>
    </>
  );
}