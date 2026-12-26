const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const { uploadAudioClip } = require("../middleware/upload");
const {
  getInterviewQuestion,
  getInterviewStats,
  evaluateAnswer,
  transcribeInterviewAudio,
  cleanupInterviewTranscript,
} = require("../controllers/aiController");

const router = express.Router();

router.get("/question", protect, getInterviewQuestion);
router.get("/stats", protect, getInterviewStats);
router.post("/transcribe", protect, uploadAudioClip, transcribeInterviewAudio);
router.post("/cleanup-transcript", protect, cleanupInterviewTranscript);
router.post("/evaluate", protect, evaluateAnswer);

module.exports = router;
