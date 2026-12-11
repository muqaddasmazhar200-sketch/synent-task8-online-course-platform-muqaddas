import "dotenv/config";
import mongoose from "mongoose";
import User from "./models/User.js";
import Course from "./models/Course.js";
import Enrollment from "./models/Enrollment.js";

// Real course videos on YouTube (freeCodeCamp channel)
const VIDEO = {
  mern: "https://www.youtube.com/watch?v=mrHNSanmqQ4",
  javascript: "https://www.youtube.com/watch?v=Zi-Q0t4gMC8",
  mysql: "https://www.youtube.com/watch?v=ER8oKX5myE0",
  sql: "https://www.youtube.com/watch?v=HXV3zeQKqGY",
  htmlCss: "https://www.youtube.com/watch?v=a_iQb1lnAEQ",
  html: "https://www.youtube.com/watch?v=kUMe1FH4CHE",
  css: "https://www.youtube.com/watch?v=1Rs2ND1ryYc",
};

const lesson = (title, videoUrl, duration) => ({ title, videoUrl, duration });

const courses = [
  {
    title: "MERN Stack Bootcamp",
    description:
      "Build full-stack web apps with MongoDB, Express, React and Node.js. Start with JavaScript basics, then build a complete MERN project step by step.",
    price: 4999,
    category: "Web Development",
    modules: [
      {
        title: "JavaScript Foundation",
        lessons: [lesson("JavaScript Course for Beginners", VIDEO.javascript, 216)],
      },
      {
        title: "Full MERN Stack Project",
        lessons: [
          lesson(
            "MERN Stack Course: MongoDB, Express, React and Node.js",
            VIDEO.mern,
            163
          ),
        ],
      },
    ],
  },
  {
    title: "JavaScript for Beginners",
    description:
      "Learn JavaScript from zero: variables, functions, arrays, objects and more, with quizzes to test what you learn.",
    price: 1999,
    category: "Programming",
    modules: [
      {
        title: "JavaScript Basics",
        lessons: [lesson("JavaScript Course for Beginners", VIDEO.javascript, 216)],
      },
    ],
  },
  {
    title: "MySQL Database Essentials",
    description:
      "Install MySQL, design tables and write SQL queries. Covers CRUD, joins, keys, data modeling and indexes.",
    price: 2499,
    category: "Databases",
    modules: [
      {
        title: "MySQL Fundamentals",
        lessons: [lesson("MySQL Database: Full Course", VIDEO.mysql, 120)],
      },
      {
        title: "SQL in Depth",
        lessons: [lesson("SQL Tutorial: Full Database Course", VIDEO.sql, 261)],
      },
    ],
  },
  {
    title: "HTML & CSS Crash Course",
    description:
      "Create modern, responsive web pages with HTML5 and CSS3, including animations and transitions.",
    price: 999,
    category: "Web Development",
    modules: [
      {
        title: "HTML",
        lessons: [lesson("Learn HTML: Full Tutorial for Beginners", VIDEO.html, 248)],
      },
      {
        title: "HTML and CSS Together",
        lessons: [lesson("Learn HTML and CSS: Full Course", VIDEO.htmlCss, 322)],
      },
      {
        title: "CSS",
        lessons: [lesson("CSS Tutorial: Zero to Hero", VIDEO.css, 379)],
      },
    ],
  },
];

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    // Admin account (created, or upgraded if the email already exists)
    let admin = await User.findOne({ email: "admin@example.com" });
    if (!admin) {
      await User.create({
        name: "Admin",
        email: "admin@example.com",
        password: "admin123",
        role: "admin",
        isVerified: true,
      });
      console.log("Admin created: admin@example.com / admin123");
    } else {
      admin.role = "admin";
      admin.isVerified = true;
      await admin.save();
      console.log("Existing admin@example.com is now an admin");
    }

    // Reset courses (development only!)
    await Enrollment.deleteMany({});
    await Course.deleteMany({});
    await Course.insertMany(courses);
    console.log(`${courses.length} sample courses added`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exit(1);
  }
};

run();