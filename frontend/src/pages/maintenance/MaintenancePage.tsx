import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosInstance } from '@/api/axios';
import { Maintenance, PageResponse, Resource } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import { Wrench, Calendar, Plus } from 'lucide-react';

export const MaintenancePage: React.FC = () => {
  const queryClient = useQueryClient();
  const [resourceId, setResourceId] = useState<string>('');
  const [startTime, setStartTime] = useState(dayjs().add(1, 'day').hour(10).minute(0).format('YYYY-MM-DDTHH:mm'));
  const [endTime, setEndTime] = useState(dayjs().add(1, 'day').hour(12).minute(0).format('YYYY-MM-DDTHH:mm'));
  const [reason, setReason] = useState('');

  const { data: resourcesPage } = useQuery({
    queryKey: ['maintenanceResources'],
    queryFn: async () => {
      const res = await axiosInstance.get<any>('/resources?size=100');
      return res.data.data as PageResponse<Resource>;
    },
  });

  const { data: maintenancePage, isLoading } = useQuery({
    queryKey: ['maintenanceList'],
    queryFn: async () => {
      const res = await axiosInstance.get<any>('/maintenance?size=50');
      return res.data.data as PageResponse<Maintenance>;
    },
  });

  const scheduleMutation = useMutation({
    mutationFn: async () => {
      const res = await axiosInstance.post('/maintenance', {
        resourceId: Number(resourceId),
        startTime: startTime.length === 16 ? `${startTime}:00` : startTime,
        endTime: endTime.length === 16 ? `${endTime}:00` : endTime,
        reason,
      });
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(data?.message || 'Maintenance window scheduled');
      setReason('');
      queryClient.invalidateQueries({ queryKey: ['maintenanceList'] });
      queryClient.invalidateQueries({ queryKey: ['resources'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to schedule maintenance');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resourceId || !reason.trim()) {
      toast.error('Please select a resource and enter a reason');
      return;
    }
    scheduleMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Maintenance Management</h1>
        <p className="text-muted-foreground mt-1 text-sm">Schedule maintenance windows and automatically resolve booking conflicts.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Plus className="w-5 h-5 text-primary" /> Schedule Maintenance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="maint-resource">Resource</Label>
                <select
                  id="maint-resource"
                  value={resourceId}
                  onChange={(e) => setResourceId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">Select a resource...</option>
                  {resourcesPage?.content?.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.location})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="maint-start">Start Time</Label>
                <Input
                  id="maint-start"
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="maint-end">End Time</Label>
                <Input
                  id="maint-end"
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="maint-reason">Reason</Label>
                <Input
                  id="maint-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Quarterly hardware servicing"
                />
              </div>

              <Button type="submit" className="w-full" disabled={scheduleMutation.isPending}>
                {scheduleMutation.isPending ? 'Scheduling...' : 'Schedule Maintenance'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="glass-card lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Wrench className="w-5 h-5 text-amber-500" /> Scheduled Windows
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
              </div>
            ) : maintenancePage?.content && maintenancePage.content.length > 0 ? (
              <div className="space-y-3">
                {maintenancePage.content.map((m) => (
                  <div key={m.id} className="p-4 rounded-xl border border-border bg-secondary/30 dark:bg-slate-900/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">{m.resource?.name || 'Resource'}</span>
                        <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20">
                          {m.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{m.reason}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>
                          {dayjs(m.startTime).format('MMM D, YYYY h:mm A')} – {dayjs(m.endTime).format('MMM D, YYYY h:mm A')}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                No maintenance windows scheduled. All systems operational.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
