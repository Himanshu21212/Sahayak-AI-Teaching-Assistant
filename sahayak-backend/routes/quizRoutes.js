import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  generateQuiz,
  listQuizzes,
  updateQuiz,
  deleteQuiz
} from "../controllers/quizController.js";

const router = express.Router();

router.get("/", authMiddleware, listQuizzes);
router.put("/:id", authMiddleware, updateQuiz);
router.delete("/:id", authMiddleware, deleteQuiz);
router.post("/generate", authMiddleware, generateQuiz);

export default router;
