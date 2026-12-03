/**
 * Role-specific interview question banks and fallback topic lists.
 */

const ROLE_QUESTIONS = {
  "Frontend Developer": [
    {
      id: "fe-react-state",
      type: "technical",
      question:
        "Explain the difference between state and props in React. When would you lift state up to a parent component?",
    },
    {
      id: "fe-react-hooks",
      type: "technical",
      question:
        "What are React hooks? Explain how the useEffect dependency array controls when an effect runs.",
    },
    {
      id: "fe-react-performance",
      type: "technical",
      question:
        "How would you find and fix unnecessary re-renders in a React application?",
    },
    {
      id: "fe-js-events",
      type: "technical",
      question:
        "Explain event delegation in JavaScript and how it helps when rendering dynamic lists.",
    },
    {
      id: "fe-css-layout",
      type: "technical",
      question:
        "How do you decide between CSS Grid and Flexbox when building a responsive page layout?",
    },
    {
      id: "fe-virtual-dom",
      type: "technical",
      question:
        "What is the virtual DOM, and why does it not automatically make every DOM update cheap?",
    },
  ],
  "Backend Developer": [
    {
      id: "be-node-event-loop",
      type: "technical",
      question:
        "Explain the Node.js event loop and how it handles asynchronous I/O without blocking the main thread.",
    },
    {
      id: "be-express-middleware",
      type: "technical",
      question:
        "How does Express middleware work? Describe how you would structure authentication middleware for an API.",
    },
    {
      id: "be-rest-design",
      type: "technical",
      question:
        "Design a REST API for a task management application. Which resources, endpoints, and status codes would you use?",
    },
    {
      id: "be-auth",
      type: "technical",
      question:
        "How would you add JWT authentication and refresh tokens to an Express API?",
    },
    {
      id: "be-mongo-index",
      type: "technical",
      question:
        "How do MongoDB indexes improve query performance, and when can adding an index make things worse?",
    },
    {
      id: "be-error-handling",
      type: "technical",
      question:
        "How would you handle validation and errors consistently in a production Express application?",
    },
  ],
  "Full Stack Developer": [
    {
      id: "fs-form-flow",
      type: "technical",
      question:
        "Walk me through how a React form submits data to an Express API, gets validated, and stores the record in MongoDB.",
    },
    {
      id: "fs-security",
      type: "technical",
      question:
        "How would you secure a MERN application end to end? Cover authentication, authorization, input validation, and secrets.",
    },
    {
      id: "fs-deployment",
      type: "technical",
      question:
        "How would you deploy a full-stack application and manage environment variables across development and production?",
    },
    {
      id: "fs-performance",
      type: "technical",
      question:
        "A full-stack API endpoint is fast locally but slow in production. How would you diagnose and fix it?",
    },
    {
      id: "fs-caching",
      type: "technical",
      question:
        "When would you add caching or server-side rendering to a full-stack application? What trade-offs would you consider?",
    },
    {
      id: "fs-validation",
      type: "technical",
      question:
        "How do you keep frontend and backend validation consistent without duplicating business rules everywhere?",
    },
  ],
  "Data Analyst": [
    {
      id: "da-sql-joins",
      type: "technical",
      question:
        "Explain the difference between INNER JOIN, LEFT JOIN, and FULL OUTER JOIN with a practical example.",
    },
    {
      id: "da-cleaning",
      type: "technical",
      question:
        "How would you clean a messy dataset before analysis? What checks would you run first?",
    },
    {
      id: "da-statistics",
      type: "technical",
      question:
        "Explain p-values and hypothesis testing to a non-technical stakeholder. What does a p-value actually tell us?",
    },
    {
      id: "da-power-bi",
      type: "technical",
      question:
        "How would you design a Power BI dashboard for weekly sales performance? Which visuals and filters would you include?",
    },
    {
      id: "da-correlation",
      type: "technical",
      question:
        "What is the difference between correlation and causation? Give an example of a misleading correlation.",
    },
    {
      id: "da-outliers",
      type: "technical",
      question:
        "How would you detect and handle outliers in a dataset? When should an outlier be kept?",
    },
  ],
  "Software Engineer": [
    {
      id: "se-dsa-complexity",
      type: "technical",
      question:
        "How do you decide between a hash map and a sorted array for a problem? Explain the time and space trade-offs.",
    },
    {
      id: "se-dsa-tree",
      type: "technical",
      question:
        "Given a binary tree, how would you check whether it is balanced? Walk through your approach and complexity.",
    },
    {
      id: "se-oop-design",
      type: "technical",
      question:
        "Explain encapsulation, inheritance and polymorphism using a small example from a project you built.",
    },
    {
      id: "se-dbms",
      type: "technical",
      question:
        "How would you design the database schema for a job application tracker? Discuss keys, indexes and normalization.",
    },
    {
      id: "se-debugging",
      type: "technical",
      question:
        "A production API is returning intermittent 500 errors. How would you debug it from logs to root cause?",
    },
    {
      id: "se-project",
      type: "behavioral",
      question:
        "Tell me about the most technically challenging project you have built. What decisions did you make and what would you improve?",
    },
  ],
};

const ROLE_TOPICS = {
  "Frontend Developer": [
    "React state and hooks",
    "JavaScript fundamentals",
    "Responsive CSS and accessibility",
  ],
  "Backend Developer": [
    "Node.js event loop",
    "Express middleware and error handling",
    "MongoDB indexing and data modelling",
  ],
  "Full Stack Developer": [
    "REST API design",
    "Authentication and security",
    "React state management",
  ],
  "Data Analyst": [
    "SQL joins and window functions",
    "Data cleaning and visualization",
    "Hypothesis testing and statistics",
  ],
  "Software Engineer": [
    "Data structures and algorithms",
    "OOP and DBMS fundamentals",
    "Project deep-dives and debugging",
  ],
};

const DEFAULT_ROLE = "Full Stack Developer";

module.exports = {
  ROLE_QUESTIONS,
  ROLE_TOPICS,
  DEFAULT_ROLE,
};
