import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosInstance } from '@/api/axios';
import { Booking, PageResponse } from '@/types';
import dayjs from 'dayjs';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Check, X, Calendar, Clock, User, FileText } from 'lucide-react';

export const ApprovalsPage: React.FC = () => {
  const queryClient = useQueryClient();

  const { data: pendingApprovals, isLoading } = useQuery({
    queryKey: ['pendingApprovals'],
    queryFn: async () => {
      const res = await axiosInstance.get<any>('/bookings?status=PENDING_APPROVAL&size=50');
      return res.data.data as PageResponse<Booking>;
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (bookingId: number) => {
      await axiosInstance.post(`/approvals/${bookingId}/approve`, { remarks: 'Approved' });
    },
    onSuccess: () => {
      toast.success('Booking approved successfully');
      queryClient.invalidateQueries({ queryKey: ['pendingApprovals'] });
      queryClient.invalidateQueries({ queryKey: ['myBookings'] }); // For Dashboard stats
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to approve booking');
    }
  });

  const rejectMutation = useMutation({
    mutationFn: async (bookingId: number) => {
      await axiosInstance.post(`/approvals/${bookingId}/reject`, { remarks: 'Rejected' });
    },
    onSuccess: () => {
      toast.success('Booking rejected');
      queryClient.invalidateQueries({ queryKey: ['pendingApprovals'] });
      queryClient.invalidateQueries({ queryKey: ['myBookings'] }); // For Dashboard stats
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to reject booking');
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Pending Approvals</h1>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
        </div>
      ) : pendingApprovals?.content && pendingApprovals.content.length > 0 ? (
        <div className="space-y-4">
          {pendingApprovals.content.map(booking => (
            <Card key={booking.id} className="glass-card hover:border-primary/30 transition-colors">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div className="flex-1 space-y-3 w-full">
                    <div className="flex items-center justify-between md:justify-start gap-3">
                      <h3 className="text-lg font-bold text-foreground">
                        {booking.resourceName || 'Unknown Resource'}
                      </h3>
                      <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20">
                        Needs Approval
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2 gap-x-6 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        <User className="w-4 h-4 text-primary shrink-0" />
                        <span className="font-medium text-foreground truncate">{booking.userName}</span>
                        <span className="text-xs truncate">({booking.userEmail})</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-emerald-400" />
                        <span>{dayjs(booking.startTime).format('MMM D, YYYY')}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-accent" />
                        <span>{dayjs(booking.startTime).format('h:mm A')} - {dayjs(booking.endTime).format('h:mm A')}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-purple-400" />
                        <span className="truncate">{booking.purpose || 'No purpose provided'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 w-full md:w-auto mt-4 md:mt-0">
                    <Button 
                      variant="outline" 
                      className="flex-1 md:flex-none border-destructive/30 hover:bg-destructive/10 text-destructive hover:text-destructive"
                      disabled={rejectMutation.isPending || approveMutation.isPending}
                      onClick={() => rejectMutation.mutate(booking.id)}
                    >
                      <X className="w-4 h-4 mr-2" /> Reject
                    </Button>
                    <Button 
                      className="flex-1 md:flex-none bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                      disabled={approveMutation.isPending || rejectMutation.isPending}
                      onClick={() => approveMutation.mutate(booking.id)}
                    >
                      <Check className="w-4 h-4 mr-2" /> Approve
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="glass-card p-12 rounded-2xl border-border text-center flex flex-col items-center justify-center min-h-[300px]">
          <div className="w-16 h-16 rounded-full bg-secondary/50 dark:bg-slate-800/50 flex items-center justify-center mb-4">
            <Check className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-bold mb-2 text-foreground">All caught up!</h3>
          <p className="text-muted-foreground">There are no pending resource bookings requiring your approval.</p>
        </div>
      )}
    </div>
  );
};
