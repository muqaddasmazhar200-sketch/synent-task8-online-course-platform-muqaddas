// Show a price like "Rs. 4,999", or "Free" when the price is 0
export const formatPrice = (price) =>
  price === 0 ? "Free" : `Rs. ${price.toLocaleString("en-US")}`;

// Count modules, lessons and total minutes of a course
export const courseStats = (course) => {
  const modules = course.modules || [];
  let lessons = 0;
  let minutes = 0;

  modules.forEach((mod) => {
    (mod.lessons || []).forEach((lesson) => {
      lessons += 1;
      minutes += lesson.duration || 0;
    });
  });

  return { modules: modules.length, lessons, minutes };
};