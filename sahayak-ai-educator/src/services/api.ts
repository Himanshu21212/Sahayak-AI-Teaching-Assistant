const BASE = import.meta.env.VITE_API_BASE_URL || '/api';

const auth = () => ({
  Authorization: `Bearer ${localStorage.getItem('token') || ''}`
});

async function request(path: string, options: RequestInit = {}) {
  let response: Response;

  try {
    response = await fetch(`${BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...auth(),
        ...options.headers
      }
    });
  } catch {
    throw new Error(
      'Network unavailable. Check your connection and retry.'
    );
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error || `Request failed (${response.status}). Please retry.`
    );
  }

  return data;
}

export type Settings = {
  topic: string;
  grade: string;
  subject: string;
  duration: number;
  language: string;
  difficulty: string;
  learningGoals: string;
  location?: string;
};

export type Question = {
  question: string;
  options: string[];
  answer: string;
};

export type Material = {
  _id: string;
  topic: string;
  grade?: number;
  subject?: string;
  kind?: string;
  location?: string;
  content?: string;
  questions?: Question[];
  createdAt: string;
  updatedAt?: string;
};

export const api = {
  register: (data: {
    name: string;
    email: string;
    password: string;
    school: string;
    location: string;
  }) => request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  login: (data: { email: string; password: string }) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  generateLesson: (data: Settings) =>
    request('/lesson/generate', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  generateLocalLesson: (data: Settings) =>
    request('/lesson/generate-local', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  generateQuiz: (data: Partial<Settings>) =>
    request('/quiz/generate', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  listLessons: (): Promise<Material[]> =>
    request('/lesson'),

  listQuizzes: (): Promise<Material[]> =>
    request('/quiz'),

  updateLesson: (
    id: string,
    data: Pick<Material, 'topic' | 'content'>
  ): Promise<Material> =>
    request(`/lesson/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),

  updateQuiz: (
    id: string,
    data: Pick<Material, 'topic' | 'questions'>
  ): Promise<Material> =>
    request(`/quiz/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),

  deleteLesson: (id: string) =>
    request(`/lesson/${id}`, { method: 'DELETE' }),

  deleteQuiz: (id: string) =>
    request(`/quiz/${id}`, { method: 'DELETE' }),
};
