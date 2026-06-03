import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/shared/lib/apiClient';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { Select } from '@/shared/components/ui/Select';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/Card';
import { useToast } from '@/shared/components/ui/Toast';
import { useAuthStore } from '@/app/store/authStore';

export function HrPage() {
  const queryClient = useQueryClient();
  const { show } = useToast();
  const canRequestLeave = useAuthStore((s) => s.hasPermission('leaves:create'));
  const [leaveType, setLeaveType] = useState('annual');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');

  const { data: today } = useQuery({
    queryKey: ['attendance-today'],
    queryFn: () => apiRequest<{ id: string; checkIn: string; checkOut: string | null; workHours: number } | null>('/attendance/today'),
  });

  const { data: balance } = useQuery({
    queryKey: ['leave-balance'],
    queryFn: () =>
      apiRequest<{ year: number; balance: { type: string; entitlement: number; used: number; remaining: number }[] }>(
        '/leaves/balance',
      ),
  });

  const checkIn = useMutation({
    mutationFn: () => apiRequest('/attendance/check-in', { method: 'POST', body: '{}' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['attendance-today'] }),
  });

  const checkOut = useMutation({
    mutationFn: () => apiRequest('/attendance/check-out', { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['attendance-today'] }),
  });

  const requestLeave = useMutation({
    mutationFn: () =>
      apiRequest('/leaves', {
        method: 'POST',
        body: JSON.stringify({ type: leaveType, startDate, endDate, reason }),
      }),
    onSuccess: () => {
      show('Leave request submitted');
      setStartDate('');
      setEndDate('');
      setReason('');
      queryClient.invalidateQueries({ queryKey: ['leave-balance'] });
    },
  });

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">HR</h2>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Attendance today</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {today ? (
              <p className="text-sm text-slate-600">
                Checked in: {today.checkIn ? new Date(today.checkIn).toLocaleTimeString() : '—'}
                {today.checkOut && ` · Out: ${new Date(today.checkOut).toLocaleTimeString()}`}
                {today.workHours > 0 && ` · ${today.workHours}h`}
              </p>
            ) : (
              <p className="text-sm text-slate-500">Not checked in yet</p>
            )}
            <div className="flex gap-2">
              <Button size="sm" onClick={() => checkIn.mutate()} loading={checkIn.isPending} disabled={!!today?.checkIn && !today?.checkOut}>
                Check in
              </Button>
              <Button size="sm" variant="secondary" onClick={() => checkOut.mutate()} loading={checkOut.isPending} disabled={!today?.checkIn || !!today?.checkOut}>
                Check out
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Leave balance ({balance?.year})</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {balance?.balance?.map((b) => (
                <li key={b.type} className="flex justify-between capitalize">
                  <span>{b.type}</span>
                  <span className="text-slate-600">
                    {b.remaining} / {b.entitlement} left
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {canRequestLeave && (
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Request leave</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Type"
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                options={[
                  { value: 'annual', label: 'Annual' },
                  { value: 'sick', label: 'Sick' },
                  { value: 'personal', label: 'Personal' },
                  { value: 'unpaid', label: 'Unpaid' },
                ]}
              />
              <Input label="Start date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <Input label="End date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              <Input label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} className="sm:col-span-2" />
              <Button
                onClick={() => requestLeave.mutate()}
                disabled={!startDate || !endDate}
                loading={requestLeave.isPending}
              >
                Submit request
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
