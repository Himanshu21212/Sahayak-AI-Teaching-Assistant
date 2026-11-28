import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  generateLessonPlan,
  generateLocalizedLesson,
  listLessons,
  updateLesson,
  deleteLesson
} from "../controllers/lessonController.js";

const router = express.Router();

router.get("/", authMiddleware, listLessons);
router.put("/:id", authMiddleware, updateLesson);
router.delete("/:id", authMiddleware, deleteLesson);
router.post("/generate", authMiddleware, generateLessonPlan);
router.post("/generate-local", authMiddleware, generateLocalizedLesson);

export default router;
