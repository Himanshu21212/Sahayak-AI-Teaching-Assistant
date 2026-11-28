import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { api, type Material } from '@/services/api';
import GenerationSettings, { defaults } from './GenerationSettings';
import Loader from './Loader';
import ResultCard from './ResultCard';

export default function QuizForm() {
  const [settings, setSettings] = useState({ ...defaults });
  const [result, setResult] = useState<Material | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const generate = async () => {
    if (!settings.topic.trim()) {
      setError('Please enter a topic.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      setResult(await api.generateQuiz(settings));
    } catch (err) {
      setError(err instanceof Error
        ? err.message
        : 'Something went wrong. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Generate Quiz / Worksheet</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <GenerationSettings
            value={settings}
            onChange={setSettings}
            localized={false}
            quiz={true}
          />

          <Button
            onClick={generate}
            className="w-full"
            disabled={loading}
          >
            {loading ? 'Generating…' : 'Generate Quiz / Worksheet'}
          </Button>
        </CardContent>
      </Card>

      {loading && (
        <Loader message="Creating your quiz. This may take a moment…" />
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm"
        >
          <p>{error}</p>

          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={generate}
            disabled={loading}
          >
            Retry
          </Button>
        </div>
      )}

      {result && (
        <ResultCard
          data={result}
          type="quiz"
          onClear={() => setResult(null)}
        />
      )}
    </div>
  );
}
