import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosInstance } from '@/api/axios';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, MapPin, User, FileText, CheckCircle } from 'lucide-react';
import dayjs from 'dayjs';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

interface BookingDetailsDialogProps {
  booking: any | null;
  isOpen: boolean;
  onClose: () => void;
}

export const BookingDetailsDialog: React.FC<BookingDetailsDialogProps> = ({ booking, isOpen, onClose }) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const checkInMutation = useMutation({
    mutationFn: async () => {
      if (!booking?.id) return;
      await axiosInstance.post(`/bookings/${booking.id}/check-in`);
    },
    onSuccess: () => {
      toast.success('Successfully checked in!');
      queryClient.invalidateQueries({ queryKey: ['calendarBookings'] });
      queryClient.invalidateQueries({ queryKey: ['myBookings'] });
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to check in');
    }
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      if (!booking?.id) return;
      await axiosInstance.post(`/bookings/${booking.id}/cancel`, { reason: 'Cancelled from calendar' });
    },
    onSuccess: () => {
      toast.success('Booking cancelled');
      queryClient.invalidateQueries({ queryKey: ['calendarBookings'] });
      queryClient.invalidateQueries({ queryKey: ['myBookings'] });
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to cancel booking');
    }
  });

  if (!booking) return null;

  const isOwner = user?.id === booking.userId;
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'RESOURCE_MANAGER';
  const canModify = isOwner || isAdmin;
  const isPast = dayjs(booking.endTime).isBefore(dayjs());
  const canCheckIn = booking.status === 'CONFIRMED' && !booking.checkedInAt && !isPast && isOwner;
  const canCancel = ['CONFIRMED', 'PENDING_APPROVAL'].includes(booking.status) && !isPast && canModify;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'CONFIRMED': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'CHECKED_IN': return 'bg-teal-500/10 text-teal-400 border-teal-500/20';
      case 'PENDING_APPROVAL': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'CANCELLED':
      case 'REJECTED':
      case 'AUTO_RELEASED': return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'COMPLETED': return 'bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/20';
      default: return 'bg-secondary/80 dark:bg-muted/10 text-muted-foreground border-border/50';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] border-border bg-background/95 backdrop-blur-xl text-foreground shadow-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between mt-2">
            <DialogTitle className="text-xl font-bold tracking-tight">{booking.resourceName || 'Resource Booking'}</DialogTitle>
            <Badge variant="outline" className={getStatusColor(booking.status)}>
              {booking.status?.replace('_', ' ')}
            </Badge>
          </div>
          <DialogDescription className="text-muted-foreground hidden">
            View booking details
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="flex items-center gap-3 text-sm text-foreground">
            <Calendar className="w-5 h-5 text-primary" />
            <span className="font-medium">{dayjs(booking.startTime).format('dddd, MMMM D, YYYY')}</span>
          </div>
          
          <div className="flex items-center gap-3 text-sm text-foreground">
            <Clock className="w-5 h-5 text-accent" />
            <span className="font-medium">
              {dayjs(booking.startTime).format('h:mm A')} - {dayjs(booking.endTime).format('h:mm A')}
            </span>
          </div>

          <div className="flex items-center gap-3 text-sm text-foreground">
            <User className="w-5 h-5 text-purple-400" />
            <div>
              <span className="font-medium block">{booking.userName || 'Unknown User'}</span>
              {booking.userEmail && <span className="text-xs text-muted-foreground">{booking.userEmail}</span>}
            </div>
          </div>

          {booking.purpose && (
            <div className="flex items-start gap-3 text-sm text-foreground">
              <FileText className="w-5 h-5 text-emerald-400 mt-0.5" />
              <p className="font-medium leading-relaxed">{booking.purpose}</p>
            </div>
          )}

          {booking.checkedInAt && (
            <div className="flex items-center gap-3 text-sm text-emerald-400 mt-2 p-3 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
              <CheckCircle className="w-5 h-5" />
              <span className="font-semibold">Checked in at {dayjs(booking.checkedInAt).format('h:mm A')}</span>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0 mt-4 border-t border-border/60 pt-4">
          <Button variant="outline" className="border-border bg-secondary/50 dark:bg-slate-900/50 hover:bg-secondary dark:hover:bg-slate-800" onClick={onClose}>
            Close
          </Button>
          {canCancel && (
            <Button 
              variant="outline" 
              className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => cancelMutation.mutate()}
              disabled={cancelMutation.isPending}
            >
              Cancel Booking
            </Button>
          )}
          {canCheckIn && (
            <Button 
              className="bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
              onClick={() => checkInMutation.mutate()}
              disabled={checkInMutation.isPending}
            >
              Check In
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
