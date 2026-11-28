import { useEffect, useState } from 'react';
import { api, type Material } from '@/services/api';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { toast } from 'sonner';
import ResultCard from './ResultCard';
import Loader from './Loader';

export default function MaterialLibrary() {
  const [items, setItems] = useState<
    (Material & { type: 'lesson' | 'quiz' })[]
  >([]);

  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [grade, setGrade] = useState('all');
  const [subject, setSubject] = useState('all');
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');

    try {
      const [lessons, quizzes] = await Promise.all([
        api.listLessons(),
        api.listQuizzes()
      ]);

      setItems([
        ...lessons.map(i => ({ ...i, type: 'lesson' as const })),
        ...quizzes.map(i => ({ ...i, type: 'quiz' as const }))
      ].sort((a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime()
      ));
    } catch (err) {
      setError(err instanceof Error
        ? err.message
        : 'Could not load your library.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const remove = async (item: typeof items[number]) => {
    if (!window.confirm(
      `Delete “${item.topic}”? This cannot be undone.`
    )) return;

    setDeleting(item._id);

    try {
      if (item.type === 'lesson') {
        await api.deleteLesson(item._id);
      } else {
        await api.deleteQuiz(item._id);
      }

      setItems(previous =>
        previous.filter(i => i._id !== item._id)
      );

      if (selected === item._id) setSelected(null);

      toast.success('Removed from your library.');
    } catch (err) {
      toast.error(err instanceof Error
        ? err.message
        : 'Could not delete.');
    } finally {
      setDeleting(null);
    }
  };

  const subjects = [
    ...new Set(items.map(i => i.subject).filter(Boolean))
  ].sort();

  const filtered = items.filter(i =>
    (type === 'all' || i.type === type) &&
    (grade === 'all' || String(i.grade) === grade) &&
    (subject === 'all' || i.subject === subject) &&
    `${i.topic} ${i.subject || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const opened = items.find(i => i._id === selected);

  return (
    <section className="space-y-5" aria-label="My library">
      <div>
        <h3 className="text-2xl font-bold">My library</h3>
        <p className="text-muted-foreground">
          Your saved lessons and quizzes, available whenever you sign in.
        </p>
      </div>

      {loading ? (
        <Loader message="Loading your materials…" />
      ) : error ? (
        <div role="alert" className="rounded-lg border border-destructive p-4">
          {error}
          <Button variant="outline" className="ml-3" onClick={load}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            <Input
              aria-label="Search materials"
              placeholder="Search by topic or subject"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            <Select value={type} onValueChange={setType}>
              <SelectTrigger aria-label="Filter by type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All materials</SelectItem>
                <SelectItem value="lesson">Lessons</SelectItem>
                <SelectItem value="quiz">Quizzes</SelectItem>
              </SelectContent>
            </Select>

            <Select value={grade} onValueChange={setGrade}>
              <SelectTrigger aria-label="Filter by grade">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All grades</SelectItem>

                {Array.from({ length: 12 }, (_, n) => (
                  <SelectItem key={n} value={String(n + 1)}>
                    Grade {n + 1}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger aria-label="Filter by subject">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All subjects</SelectItem>

                {subjects.map(s => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <p className="text-sm text-muted-foreground">
            {filtered.length} {filtered.length === 1 ? 'material' : 'materials'}
          </p>

          {opened && (
            <ResultCard
              key={opened._id}
              data={opened}
              type={opened.type}
              onClear={() => setSelected(null)}
              onSaved={updated =>
                setItems(previous =>
                  previous.map(i =>
                    i._id === updated._id
                      ? { ...updated, type: i.type }
                      : i
                  )
                )
              }
            />
          )}

          {!filtered.length ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
              {items.length
                ? 'No materials match these filters.'
                : 'Your generated lessons and quizzes will appear here.'}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filtered.map(item => (
                <Card key={item._id}>
                  <CardContent className="flex items-start justify-between gap-3 pt-5">
                    <div className="min-w-0">
                      <h4 className="truncate font-semibold">
                        {item.topic}
                      </h4>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {item.type === 'quiz'
                          ? 'Quiz'
                          : item.kind === 'local'
                            ? 'Local lesson'
                            : 'Lesson'}

                        {item.grade ? ` · Grade ${item.grade}` : ''}
                        {item.subject ? ` · ${item.subject}` : ''}
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {new Date(
                          item.updatedAt || item.createdAt
                        ).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col gap-2">
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelected(item._id);
                          window.setTimeout(() =>
                            document
                              .querySelector('[aria-label="My library"]')
                              ?.scrollIntoView({ behavior: 'smooth' }),
                          50);
                        }}
                      >
                        Open
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={deleting === item._id}
                        onClick={() => remove(item)}
                      >
                        {deleting === item._id ? 'Deleting…' : 'Delete'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
