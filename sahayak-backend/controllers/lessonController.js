import Lesson from "../models/Lesson.js";
import {
  generateMaterial,
  lessonBudget,
  GenerationError
} from "../utils/materialGeneration.js";

const validSettings = ({
  topic, grade, subject, duration,
  language, difficulty, learningGoals
}) =>
  typeof topic === "string" &&
  topic.trim() && topic.length <= 160 &&
  Number.isInteger(Number(grade)) &&
  Number(grade) >= 1 && Number(grade) <= 12 &&
  Number.isInteger(Number(duration)) &&
  Number(duration) >= 10 && Number(duration) <= 120 &&
  typeof subject === "string" && subject.length <= 80 &&
  typeof learningGoals === "string" &&
  learningGoals.length <= 500 &&
  ["English", "Hindi"].includes(language) &&
  ["Beginner", "Standard", "Advanced"].includes(difficulty);

export const generateLessonPlan = async (req, res) => {
  try {
    const teacher = req.teacher;

    const {
      topic,
      grade = 6,
      subject = "General",
      duration = 40,
      language = "English",
      difficulty = "Standard",
      learningGoals = ""
    } = req.body;

    if (!validSettings({
      topic, grade, subject, duration,
      language, difficulty, learningGoals
    })) {
      return res.status(400).json({
        error: "Check your lesson settings and try again."
      });
    }

    const budget = lessonBudget(Number(duration), language);

    const prompt = `
Create a clear lesson plan on "${topic}" for grade ${grade} students in India.
Subject: ${subject}. Duration: ${duration} minutes.
Language: ${language}. Difficulty: ${difficulty}.
Teacher's learning goals: ${learningGoals || "Choose appropriate goals"}.
Use concise Markdown headings, a timed teaching outline,
key concepts, one example, activities and short exercises
with answers. Keep the complete plan to about ${budget.words}
words; no repeated explanations or filler.
`;

    const content = await generateMaterial({
      prompt,
      tokens: budget.tokens
    });

    const lesson = await Lesson.create({
      teacherId: teacher._id,
      topic,
      grade: Number(grade),
      subject,
      duration: Number(duration),
      language,
      difficulty,
      learningGoals,
      location: teacher.location,
      content
    });

    res.status(200).json(lesson);
  } catch (err) {
    if (err instanceof GenerationError) {
      return res.status(err.status).json({ error: err.message });
    }

    res.status(500).json({ error: "Lesson generation failed" });
  }
};

export const generateLocalizedLesson = async (req, res) => {
  try {
    const teacher = req.teacher;

    const {
      topic,
      location,
      grade = 6,
      subject = "General",
      duration = 40,
      language = "English",
      difficulty = "Standard",
      learningGoals = ""
    } = req.body;

    if (
      !validSettings({
        topic, grade, subject, duration,
        language, difficulty, learningGoals
      }) ||
      (location != null &&
        (typeof location !== "string" || location.length > 100))
    ) {
      return res.status(400).json({
        error: "Check your lesson settings and try again."
      });
    }

    const region = location || teacher.location || "India";
    const budget = lessonBudget(Number(duration), language);

    const prompt = `
Generate a culturally relevant lesson plan on "${topic}"
for students in "${region}".
Grade: ${grade}. Subject: ${subject}. Duration: ${duration} minutes.
Language: ${language}. Difficulty: ${difficulty}.
Teacher's learning goals: ${learningGoals || "Choose appropriate goals"}.
Use concise Markdown headings, a timed outline, key concepts,
local examples, an activity and short exercises with answers.
Keep the complete plan to about ${budget.words} words;
avoid repetition and filler.
`;

    const content = await generateMaterial({
      prompt,
      tokens: budget.tokens
    });

    const lesson = await Lesson.create({
      teacherId: teacher._id,
      topic,
      grade: Number(grade),
      subject,
      duration: Number(duration),
      language,
      difficulty,
      learningGoals,
      kind: "local",
      location: region,
      content
    });

    res.status(200).json(lesson);
  } catch (err) {
    if (err instanceof GenerationError) {
      return res.status(err.status).json({ error: err.message });
    }

    res.status(500).json({
      error: "Localized lesson generation failed"
    });
  }
};

export const listLessons = async (req, res) => {
  try {
    const lessons = await Lesson.find({
      teacherId: req.teacher._id
    }).sort({
      updatedAt: -1,
      createdAt: -1
    }).limit(200);

    res.json(lessons);
  } catch {
    res.status(500).json({ error: "Could not load lessons." });
  }
};

export const updateLesson = async (req, res) => {
  const { content, topic } = req.body;

  if (
    typeof content !== "string" ||
    !content.trim() ||
    content.length > 60000 ||
    typeof topic !== "string" ||
    !topic.trim() ||
    topic.length > 160
  ) {
    return res.status(400).json({
      error: "Enter a title and lesson content."
    });
  }

  try {
    const lesson = await Lesson.findOneAndUpdate(
      { _id: req.params.id, teacherId: req.teacher._id },
      { $set: {
        topic: topic.trim(),
        content,
        updatedAt: new Date()
      }},
      { new: true, runValidators: true }
    );

    if (!lesson) {
      return res.status(404).json({ error: "Lesson not found." });
    }

    res.json(lesson);
  } catch {
    res.status(400).json({ error: "Could not save lesson." });
  }
};

export const deleteLesson = async (req, res) => {
  try {
    const result = await Lesson.findOneAndDelete({
      _id: req.params.id,
      teacherId: req.teacher._id
    });

    if (!result) {
      return res.status(404).json({ error: "Lesson not found." });
    }

    res.status(204).end();
  } catch {
    res.status(400).json({ error: "Could not delete lesson." });
  }
};
