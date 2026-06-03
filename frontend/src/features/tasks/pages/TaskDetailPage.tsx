import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { tasksApi } from '@/features/tasks/api/tasksApi';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { Select } from '@/shared/components/ui/Select';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/Card';
import { useToast } from '@/shared/components/ui/Toast';

const STATUSES = ['todo', 'in_progress', 'in_review', 'done', 'blocked'];

export function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { show } = useToast();
  const [comment, setComment] = useState('');
  const [hours, setHours] = useState('1');

  const { data: task, isLoading } = useQuery({
    queryKey: ['task', id],
    queryFn: () => tasksApi.getById(id!),
    enabled: !!id,
  });

  const { data: comments } = useQuery({
    queryKey: ['task-comments', id],
    queryFn: () => tasksApi.comments(id!),
    enabled: !!id,
  });

  const { data: history } = useQuery({
    queryKey: ['task-history', id],
    queryFn: () => tasksApi.history(id!),
    enabled: !!id,
  });

  const { data: timeData } = useQuery({
    queryKey: ['task-time-logs', id],
    queryFn: () => tasksApi.timeLogs(id!),
    enabled: !!id,
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) => tasksApi.updateStatus(id!, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', id] });
      queryClient.invalidateQueries({ queryKey: ['task-history', id] });
      show('Status updated');
    },
  });

  const commentMutation = useMutation({
    mutationFn: () => tasksApi.addComment(id!, comment),
    onSuccess: () => {
      setComment('');
      queryClient.invalidateQueries({ queryKey: ['task-comments', id] });
      show('Comment added');
    },
  });

  const timeMutation = useMutation({
    mutationFn: () => tasksApi.logTime(id!, parseFloat(hours)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-time-logs', id] });
      queryClient.invalidateQueries({ queryKey: ['task', id] });
      show('Time logged');
    },
  });

  if (isLoading || !task) return <p className="text-slate-500">Loading task…</p>;

  return (
    <div className="space-y-6">
      <Link to={ROUTES.TASKS} className="text-sm text-indigo-600 hover:underline">
        ← Tasks
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-slate-500">{task.taskId}</p>
          <h2 className="text-2xl font-bold">{task.title}</h2>
          {task.description && <p className="mt-2 text-slate-600">{task.description}</p>}
        </div>
        <Select
          label="Status"
          value={task.status}
          onChange={(e) => statusMutation.mutate(e.target.value)}
          options={STATUSES.map((s) => ({ value: s, label: s.replace('_', ' ') }))}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Comments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <ul className="space-y-2 text-sm">
              {(comments ?? []).map((c) => (
                <li key={c.id} className="rounded-lg bg-slate-50 p-3">
                  {c.body}
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add a comment" />
              <Button onClick={() => commentMutation.mutate()} disabled={!comment.trim()} loading={commentMutation.isPending}>
                Post
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Time logs ({timeData?.totalHours ?? 0}h total)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <ul className="space-y-1 text-sm text-slate-600">
              {(timeData?.timeLogs ?? []).map((l) => (
                <li key={l.id}>
                  {l.hours}h — {new Date(l.loggedAt).toLocaleDateString()}
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <Input type="number" min="0.25" step="0.25" value={hours} onChange={(e) => setHours(e.target.value)} />
              <Button onClick={() => timeMutation.mutate()} loading={timeMutation.isPending}>
                Log time
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-slate-600">
              {(history ?? []).map((h) => (
                <li key={h.id}>
                  <span className="capitalize">{h.action.replace('_', ' ')}</span>
                  {h.field && ` · ${h.field}`}
                  <span className="text-slate-400"> — {new Date(h.createdAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
