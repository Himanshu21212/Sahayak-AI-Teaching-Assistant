import Quiz from "../models/Quiz.js";
import {
  generateMaterial,
  GenerationError
} from "../utils/materialGeneration.js";

export function parseQuiz(text) {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  const parsed = JSON.parse(cleaned);
  const questions = Array.isArray(parsed)
    ? parsed : parsed.questions;

  if (
    !Array.isArray(questions) ||
    questions.length !== 5 ||
    !questions.every(q =>
      typeof q?.question === "string" &&
      q.question.trim() &&
      Array.isArray(q.options) &&
      q.options.length === 4 &&
      q.options.every(o => typeof o === "string" && o.trim()) &&
      new Set(q.options).size === 4 &&
      q.options.includes(q.answer)
    )
  ) return null;

  return questions;
}

export const generateQuiz = async (req, res) => {
  try {
    const teacher = req.teacher;

    const {
      topic,
      grade = 6,
      subject = "General",
      difficulty = "Standard",
      language = "English",
      learningGoals = ""
    } = req.body;

    if (
      typeof topic !== "string" ||
      !topic.trim() ||
      topic.length > 160 ||
      !Number.isInteger(Number(grade)) ||
      Number(grade) < 1 ||
      Number(grade) > 12 ||
      typeof subject !== "string" ||
      subject.length > 80 ||
      typeof learningGoals !== "string" ||
      learningGoals.length > 500 ||
      !["English", "Hindi"].includes(language) ||
      !["Beginner", "Standard", "Advanced"].includes(difficulty)
    ) {
      return res.status(400).json({
        error: "Check your quiz settings and try again."
      });
    }

    const prompt = `
Create 5 multiple-choice quiz questions on "${topic}".
For grade ${grade}, subject ${subject}, difficulty ${difficulty}, in ${language}.
Learning goals: ${learningGoals || "Choose appropriate goals"}.
Each question must have four short, distinct options and one correct answer.
Keep questions and answers concise.

Return a JSON object containing a questions array.
Each question must have question, options and answer fields.
`;

    const questions = await generateMaterial({
      prompt,
      tokens: language === "Hindi" ? 1450 : 1100,
      json: true,
      parse: parseQuiz
    });

    const quiz = await Quiz.create({
      teacherId: teacher._id,
      topic,
      grade: Number(grade),
      subject,
      difficulty,
      language,
      learningGoals,
      questions
    });

    res.status(200).json(quiz);
  } catch (err) {
    if (err instanceof GenerationError) {
      return res.status(err.status).json({ error: err.message });
    }

    res.status(500).json({ error: "Quiz generation failed" });
  }
};

export const listQuizzes = async (req, res) => {
  try {
    const quizzes = await Quiz.find({
      teacherId: req.teacher._id
    }).sort({
      updatedAt: -1,
      createdAt: -1
    }).limit(200);

    res.json(quizzes);
  } catch {
    res.status(500).json({ error: "Could not load quizzes." });
  }
};

export const updateQuiz = async (req, res) => {
  const { topic, questions } = req.body;

  if (
    typeof topic !== "string" ||
    !topic.trim() ||
    topic.length > 160 ||
    !Array.isArray(questions) ||
    questions.length < 1 ||
    questions.length > 30 ||
    !questions.every(q =>
      typeof q.question === "string" &&
      q.question.trim() &&
      Array.isArray(q.options) &&
      q.options.length === 4 &&
      q.options.every(o => typeof o === "string" && o.trim()) &&
      q.options.includes(q.answer)
    )
  ) {
    return res.status(400).json({
      error: "Each question needs four options and a matching answer."
    });
  }

  try {
    const quiz = await Quiz.findOneAndUpdate(
      { _id: req.params.id, teacherId: req.teacher._id },
      { $set: {
        topic: topic.trim(),
        questions,
        updatedAt: new Date()
      }},
      { new: true, runValidators: true }
    );

    if (!quiz) {
      return res.status(404).json({ error: "Quiz not found." });
    }

    res.json(quiz);
  } catch {
    res.status(400).json({ error: "Could not save quiz." });
  }
};

export const deleteQuiz = async (req, res) => {
  try {
    const result = await Quiz.findOneAndDelete({
      _id: req.params.id,
      teacherId: req.teacher._id
    });

    if (!result) {
      return res.status(404).json({ error: "Quiz not found." });
    }

    res.status(204).end();
  } catch {
    res.status(400).json({ error: "Could not delete quiz." });
  }
};
