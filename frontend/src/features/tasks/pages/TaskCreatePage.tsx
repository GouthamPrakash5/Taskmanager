import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { tasksApi } from '@/features/tasks/api/tasksApi';
import { projectsApi } from '@/features/projects/api/projectsApi';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { Select } from '@/shared/components/ui/Select';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/Card';
import { useToast } from '@/shared/components/ui/Toast';
import { useState } from 'react';

export function TaskCreatePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { show } = useToast();
  const defaultProjectId = searchParams.get('projectId') ?? '';

  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState(defaultProjectId);
  const [priority, setPriority] = useState('medium');
  const [description, setDescription] = useState('');

  const { data: projects } = useQuery({ queryKey: ['projects'], queryFn: projectsApi.list });

  const mutation = useMutation({
    mutationFn: () => tasksApi.create({ title, projectId, description, priority }),
    onSuccess: (task) => {
      show('Task created');
      navigate(`${ROUTES.TASKS}/${task.id}`);
    },
  });

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <Link to={ROUTES.TASKS} className="text-sm text-indigo-600 hover:underline">
        ← Tasks
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>New task</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <Select
            label="Project"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            options={(projects ?? []).map((p) => ({ value: p.id, label: p.name }))}
          />
          <Select
            label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
              { value: 'critical', label: 'Critical' },
            ]}
          />
          <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <Button
            onClick={() => mutation.mutate()}
            disabled={!title.trim() || !projectId}
            loading={mutation.isPending}
          >
            Create task
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
