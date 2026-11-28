import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { Settings } from '@/services/api';

export const defaults: Settings = {
  topic: '',
  grade: '6',
  subject: 'General',
  duration: 40,
  language: 'English',
  difficulty: 'Standard',
  learningGoals: '',
  location: ''
};

export default function GenerationSettings({
  value,
  onChange,
  localized = false,
  quiz = false
}: {
  value: Settings;
  onChange: (value: Settings) => void;
  localized?: boolean;
  quiz?: boolean;
}) {
  const set = (key: keyof Settings, next: string | number) =>
    onChange({ ...value, [key]: next });

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="material-topic">Topic</Label>
        <Input
          id="material-topic"
          maxLength={160}
          placeholder="e.g., Photosynthesis"
          value={value.topic}
          onChange={e => set('topic', e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Grade</Label>
          <Select value={value.grade} onValueChange={v => set('grade', v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 12 }, (_, i) => (
                <SelectItem key={i} value={String(i + 1)}>
                  Grade {i + 1}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="material-subject">Subject</Label>
          <Input
            id="material-subject"
            maxLength={80}
            value={value.subject}
            onChange={e => set('subject', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label>Difficulty</Label>
          <Select
            value={value.difficulty}
            onValueChange={v => set('difficulty', v)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {['Beginner', 'Standard', 'Advanced'].map(v => (
                <SelectItem key={v} value={v}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Language</Label>
          <Select
            value={value.language}
            onValueChange={v => set('language', v)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {['English', 'Hindi'].map(v => (
                <SelectItem key={v} value={v}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {!quiz && (
          <div className="space-y-2">
            <Label htmlFor="material-duration">Duration (minutes)</Label>
            <Input
              id="material-duration"
              type="number"
              min={10}
              max={120}
              value={value.duration}
              onChange={e => set('duration', Number(e.target.value))}
            />
          </div>
        )}

        {localized && (
          <div className="space-y-2">
            <Label htmlFor="material-location">Location</Label>
            <Input
              id="material-location"
              maxLength={100}
              placeholder="e.g., Kanpur"
              value={value.location}
              onChange={e => set('location', e.target.value)}
            />
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="material-goals">Learning goals (optional)</Label>
        <Input
          id="material-goals"
          maxLength={500}
          placeholder="What should students be able to do?"
          value={value.learningGoals}
          onChange={e => set('learningGoals', e.target.value)}
        />
      </div>
    </div>
  );
}
