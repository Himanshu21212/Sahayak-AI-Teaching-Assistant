import mongoose from "mongoose";

const quizSchema = new mongoose.Schema({
  teacherId: String,
  topic: String,
  grade: Number,
  subject: String,
  difficulty: String,
  language: String,
  learningGoals: String,
  questions: [Object],
  updatedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Quiz", quizSchema);
