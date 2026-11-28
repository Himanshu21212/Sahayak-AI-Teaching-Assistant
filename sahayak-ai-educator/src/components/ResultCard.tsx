import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Copy, Download, X, CheckCircle2, ChevronDown, Pencil, Save } from 'lucide-react';
import { api, type Material } from '@/services/api';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import './material.css';
import { downloadMaterial } from '@/lib/materialExport';

function Markdown({ content }: { content: string }) {
  const normalized = String(content ?? '')
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, math) => '$$\n' + math + '\n$$')
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, math) => '$' + math + '$');

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkBreaks, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      skipHtml
      components={{ img: () => null }}
    >
      {normalized}
    </ReactMarkdown>
  );
}

interface ResultCardProps {
  data: Material;
  onClear: () => void;
  type: 'lesson' | 'quiz';
  onSaved?: (data: Material) => void;
}

export default function ResultCard({
  data,
  onClear,
  type,
  onSaved
}: ResultCardProps) {
  const report = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState(data);
  const [draft, setDraft] = useState(data);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCurrent(data);
    setDraft(data);
    setEditing(false);
  }, [data]);

  const save = async () => {
    setSaving(true);

    try {
      const saved = type === 'lesson'
        ? await api.updateLesson(current._id, {
            topic: draft.topic,
            content: draft.content
          })
        : await api.updateQuiz(current._id, {
            topic: draft.topic,
            questions: draft.questions
          });

      setCurrent(saved);
      setDraft(saved);
      setEditing(false);
      onSaved?.(saved);
      toast.success('Changes saved.');
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Could not save changes.'
      );
    } finally {
      setSaving(false);
    }
  };

  const close = () => {
    if (
      editing &&
      JSON.stringify(draft) !== JSON.stringify(current) &&
      !window.confirm('Discard your unsaved changes?')
    ) return;

    onClear();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        report.current?.innerText || ''
      );
      toast.success('Copied to clipboard!');
    } catch {
      toast.error('Could not copy.');
    }
  };

  const handleDownload = async (format: 'pdf' | 'docx') => {
    if (!report.current || editing) return;

    setBusy(true);

    try {
      await downloadMaterial(
        report.current,
        `${current.topic}-${type}`,
        format
      );
      toast.success('Downloaded successfully!');
    } catch {
      toast.error('Could not download. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="animate-in fade-in-50 duration-500">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-2xl capitalize">
            {current.topic}
          </CardTitle>
          <Badge className="mt-2">
            {type === 'lesson' ? 'Lesson Plan' : 'Quiz'}
          </Badge>
        </div>

        <Button
          variant="ghost"
          size="icon"
          aria-label="Close material"
          onClick={close}
        >
          <X className="h-5 w-5" />
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">

        {editing && (
          <div className="space-y-4 rounded-lg border p-4">
            <label className="block text-sm font-medium">
              Title
              <Input
                maxLength={160}
                className="mt-2"
                value={draft.topic}
                onChange={e =>
                  setDraft({ ...draft, topic: e.target.value })
                }
              />
            </label>

            {type === 'lesson' ? (
              <label className="block text-sm font-medium">
                Lesson content (Markdown)
                <Textarea
                  className="mt-2 min-h-80 font-mono"
                  value={draft.content || ''}
                  onChange={e =>
                    setDraft({ ...draft, content: e.target.value })
                  }
                />
              </label>
            ) : (
              <div className="space-y-5">
                {draft.questions?.map((q, i) => (
                  <div key={i} className="space-y-2 border-t pt-3">
                    <label className="text-sm font-medium">
                      Question {i + 1}
                      <Input
                        value={q.question}
                        onChange={e => setDraft({
                          ...draft,
                          questions: draft.questions?.map(
                            (item, j) => j === i
                              ? { ...item, question: e.target.value }
                              : item
                          )
                        })}
                      />
                    </label>

                    {q.options.map((option, j) => (
                      <label
                        key={j}
                        className="flex items-center gap-2 text-sm"
                      >
                        <input
                          type="radio"
                          name={`correct-${i}`}
                          checked={q.answer === option}
                          onChange={() => setDraft({
                            ...draft,
                            questions: draft.questions?.map(
                              (item, k) => k === i
                                ? { ...item, answer: option }
                                : item
                            )
                          })}
                          aria-label={`Correct answer option ${j + 1}`}
                        />

                        <Input
                          aria-label={`Option ${j + 1}`}
                          value={option}
                          onChange={e => setDraft({
                            ...draft,
                            questions: draft.questions?.map(
                              (item, k) => k === i
                                ? {
                                    ...item,
                                    options: item.options.map(
                                      (v, n) => n === j
                                        ? e.target.value : v
                                    ),
                                    answer: item.answer === option
                                      ? e.target.value
                                      : item.answer
                                  }
                                : item
                            )
                          })}
                        />
                      </label>
                    ))}
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <Button disabled={saving} onClick={save}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? 'Saving…' : 'Save changes'}
              </Button>

              <Button
                variant="outline"
                onClick={() => {
                  setDraft(current);
                  setEditing(false);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        <div ref={report} data-title={current.topic}>
          {type === 'lesson' ? (
            <div className="lesson-markdown rounded-xl border bg-card p-5 sm:p-8">
              <Markdown content={current.content || ''} />
            </div>
          ) : (
            <div className="space-y-4">
              {current.questions?.map((q, i) => (
                <Card key={i} className="border-2">
                  <CardContent className="pt-6 space-y-3">
                    <div className="font-semibold lesson-markdown quiz-markdown">
                      <Markdown content={`Q${i + 1}. ${q.question}`} />
                    </div>

                    <div className="grid gap-2">
                      {q.options?.map((option, j) => (
                        <div
                          key={j}
                          className={`p-3 rounded-lg border-2 ${
                            option === q.answer
                              ? 'bg-green-50 border-green-500'
                              : 'bg-card'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {option === q.answer && (
                              <CheckCircle2 className="h-4 w-4 text-green-600" />
                            )}

                            <div className="lesson-markdown quiz-markdown">
                              <Markdown
                                content={`${String.fromCharCode(65 + j)}. ${option}${
                                  option === q.answer ? ' — Correct answer' : ''
                                }`}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 pt-4">
          {!editing && (
            <Button
              variant="outline"
              className="flex-1 gap-2"
              onClick={() => setEditing(true)}
            >
              <Pencil className="h-4 w-4" />
              Edit
            </Button>
          )}

          <Button
            onClick={handleCopy}
            disabled={editing}
            variant="outline"
            className="flex-1 gap-2"
          >
            <Copy className="h-4 w-4" />
            Copy
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                disabled={busy || editing}
                variant="outline"
                className="flex-1 gap-2"
              >
                <Download className="h-4 w-4" />
                {busy ? 'Preparing...' : 'Download'}
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => handleDownload('pdf')}>
                PDF document (.pdf)
              </DropdownMenuItem>

              <DropdownMenuItem onSelect={() => handleDownload('docx')}>
                Word document (.docx)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}
