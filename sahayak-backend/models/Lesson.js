import mongoose from "mongoose";

const lessonSchema = new mongoose.Schema({
  teacherId: String,
  topic: String,
  grade: Number,
  subject: String,
  duration: Number,
  language: String,
  difficulty: String,
  learningGoals: String,
  kind: { type: String, default: "lesson" },
  location: String,
  content: String,
  updatedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Lesson", lessonSchema);
