# PrepPilot – AI-Driven Placement & Skill Gap Analyzer

A full-stack web application that analyzes student resumes against target job roles to identify skill gaps, generate personalized preparation roadmaps, and run AI-powered mock interviews.

**Live Demo:** [placement-prep-wine.vercel.app](https://placement-prep-wine.vercel.app)

## Key Features
- **PDF Resume Parsing:** Extracts candidate details and skills from uploaded PDF resumes.
- **Dynamic Skill-Gap Analysis:** Compares user skills stored in MongoDB against target job role requirements.
- **Personalized Roadmaps:** Integrates an LLM API to generate tailored preparation roadmaps.
- **AI-Powered Mock Interviews:** Provides interactive mock interview practice.
- **Authentication & Data Isolation:** Secures protected routes with JWT-based authentication and user-specific MongoDB records.

## Tech Stack
- **Frontend:** React.js, Tailwind CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB
- **Authentication:** JSON Web Tokens (JWT)
- **AI Integration:** LLM API

## Project Structure
- `frontend/` – React.js client application (deployed on Vercel)
- `backend/` – Node.js & Express.js REST API server

## Running Locally

1. Clone the repository:
   ```bash
   git clone [https://github.com/SynapticCoder111/placement-prep.git](https://github.com/SynapticCoder111/placement-prep.git)
   cd placement-prep
   ```

2. Install dependencies:
   ```bash
   cd backend
   npm install

   cd ../frontend
   npm install
   ```

3. Set up environment variables:
   - Create a `.env` file in `backend/` (and `frontend/` if needed for the API base URL) with your own values for the variables used in the code (MongoDB connection string, JWT secret, LLM API key, and port).

4. Start both servers (check `scripts` in each `package.json` for your exact start command):
   ```bash
   # In backend/
   npm run dev   # or npm start

   # In frontend/
   npm run dev   # or npm start
   ```

## Author
- **Prince Kumar** – [GitHub](https://github.com/SynapticCoder111) | [Portfolio](https://synapticcoder111.github.io)
