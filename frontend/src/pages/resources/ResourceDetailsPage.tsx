import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosInstance } from '@/api/axios';
import { Booking, Resource } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { toast } from 'sonner';
import dayjs from 'dayjs';
import { ArrowLeft, Users, MapPin, CheckCircle2, Clock } from 'lucide-react';

export const ResourceDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [purpose, setPurpose] = useState('Team Sync & Project Review');

  const { data: resource, isLoading } = useQuery({
    queryKey: ['resource', id],
    queryFn: async () => {
      const res = await axiosInstance.get<{ data: Resource }>(`/resources/${id}`);
      return res.data.data;
    },
    enabled: !!id,
  });

  const dayKey = date ? dayjs(date).format('YYYY-MM-DD') : '';

  const { data: dayBookings = [] } = useQuery({
    queryKey: ['resourceBookings', id, dayKey],
    queryFn: async () => {
      const start = dayjs(date).startOf('day').format('YYYY-MM-DDTHH:mm:ss');
      const end = dayjs(date).endOf('day').format('YYYY-MM-DDTHH:mm:ss');
      const res = await axiosInstance.get<{ data: Booking[] }>(`/bookings/resource/${id}?start=${start}&end=${end}`);
      return res.data.data || [];
    },
    enabled: !!id && !!date,
  });

  const getSlotTimes = (slot: string) => {
    const startHour = parseInt(slot.split(' - ')[0].split(':')[0], 10);
    const startTime = dayjs(date).set('hour', startHour).set('minute', 0).set('second', 0);
    const endTime = startTime.add(1, 'hour');
    return { startTime, endTime };
  };

  const isSlotBooked = (slot: string) => {
    if (!date) return false;
    const { startTime, endTime } = getSlotTimes(slot);
    return dayBookings.some((b) => {
      const bStart = dayjs(b.startTime);
      const bEnd = dayjs(b.endTime);
      return startTime.isBefore(bEnd) && endTime.isAfter(bStart);
    });
  };

  const bookMutation = useMutation({
    mutationFn: async () => {
      if (!date || !selectedSlot) throw new Error('Please select a date and time slot');
      const { startTime, endTime } = getSlotTimes(selectedSlot);

      const res = await axiosInstance.post('/bookings', {
        resourceId: Number(id),
        startTime: startTime.format('YYYY-MM-DDTHH:mm:ss'),
        endTime: endTime.format('YYYY-MM-DDTHH:mm:ss'),
        purpose: purpose.trim() || 'Resource Booking',
      });
      return res.data;
    },
    onSuccess: (response: any) => {
      const isPending = response?.data?.status === 'PENDING_APPROVAL';
      toast.success(
        <div className="flex flex-col">
          <span className="font-bold">
            {isPending ? 'Booking Submitted for Approval' : 'Booking Confirmed!'}
          </span>
          <span className="text-sm opacity-90 mt-1">
            {isPending
              ? `Your request for ${resource?.name} is pending manager approval.`
              : `You have successfully booked ${resource?.name}.`}
          </span>
        </div>,
        { duration: 4000 }
      );
      queryClient.invalidateQueries({ queryKey: ['resourceBookings', id, dayKey] });
      queryClient.invalidateQueries({ queryKey: ['myBookings'] });
      navigate('/dashboard');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to book resource');
    },
  });

  const waitlistMutation = useMutation({
    mutationFn: async () => {
      if (!date || !selectedSlot) throw new Error('Please select a date and time slot');
      const { startTime, endTime } = getSlotTimes(selectedSlot);
      const res = await axiosInstance.post('/waitlist/join', {
        resourceId: Number(id),
        startTime: startTime.format('YYYY-MM-DDTHH:mm:ss'),
        endTime: endTime.format('YYYY-MM-DDTHH:mm:ss'),
      });
      return res.data;
    },
    onSuccess: (response: any) => {
      toast.success(response?.message || 'Successfully joined FIFO waitlist');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to join waitlist');
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-64 w-full rounded-2xl" />
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <Skeleton className="h-10 w-1/2" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (!resource) {
    return <div className="text-center py-20 text-muted-foreground">Resource not found</div>;
  }

  const generateTimeSlots = () => {
    const slots = [];
    let startHour = 9;

    if (date && dayjs(date).isSame(dayjs(), 'day')) {
      const currentHour = dayjs().hour();
      startHour = Math.max(9, currentHour + 1);
    }

    for (let i = startHour; i < 18; i++) {
      const start = `${i.toString().padStart(2, '0')}:00`;
      const end = `${(i + 1).toString().padStart(2, '0')}:00`;
      slots.push(`${start} - ${end}`);
    }
    return slots;
  };

  const timeSlots = generateTimeSlots();
  const selectedSlotOccupied = selectedSlot ? isSlotBooked(selectedSlot) : false;

  return (
    <div className="space-y-6 animate-enter pb-20">
      <Button variant="ghost" className="mb-4 text-muted-foreground hover:text-foreground" onClick={() => navigate(-1)}>
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Resources
      </Button>

      {/* Hero Image */}
      <div className="relative h-64 md:h-80 w-full rounded-3xl overflow-hidden shadow-2xl">
        <div className="absolute inset-0 z-0">
          <img
            src={`/images/${resource.category}.jpg`}
            alt={resource.name}
            className="w-full h-full object-cover opacity-40"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
        </div>
        <div className="absolute bottom-6 left-6 z-20">
          <Badge variant="outline" className="mb-3 bg-black/50 backdrop-blur border-white/20 text-white">
            {resource.category.replace('_', ' ')}
          </Badge>
          <h1 className="text-4xl font-extrabold text-foreground tracking-tight">{resource.name}</h1>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-8">
          <div className="glass-panel p-6 rounded-2xl">
            <h2 className="text-xl font-semibold mb-4">About this resource</h2>
            <p className="text-muted-foreground leading-relaxed">
              {resource.description || 'Premium corporate space equipped with state-of-the-art facilities designed for maximum productivity and comfort.'}
            </p>

            <div className="flex flex-wrap gap-6 mt-6">
              <div className="flex items-center gap-2 text-sm text-foreground font-medium">
                <Users className="w-5 h-5 text-primary" />
                Up to {resource.capacity} people
              </div>
              <div className="flex items-center gap-2 text-sm text-foreground font-medium">
                <MapPin className="w-5 h-5 text-primary" />
                {resource.location}
              </div>
              <div className="flex items-center gap-2 text-sm text-foreground font-medium">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                {resource.status.replace('_', ' ')}
              </div>
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl">
            <h2 className="text-xl font-semibold mb-4">Booking Policy</h2>
            <p className="text-sm text-muted-foreground">
              {resource.requiresApproval
                ? 'This resource requires Resource Manager or Admin approval before your booking is confirmed.'
                : 'Instant confirmation enabled. Please check in within 15 minutes of your start time to prevent automatic release.'}
            </p>
          </div>
        </div>

        {/* Booking Widget */}
        <div className="relative">
          <Card className="glass-card sticky top-24 border-primary/20 shadow-[0_0_40px_-10px_rgba(59,130,246,0.15)]">
            <CardContent className="p-6">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" /> Book this Resource
              </h3>

              <div className="mb-6 bg-secondary/20 dark:bg-slate-950/50 rounded-xl p-2 border border-border">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(d) => {
                    setDate(d);
                    setSelectedSlot(null);
                  }}
                  className="rounded-md border-transparent bg-transparent w-full flex justify-center"
                  disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))}
                />
              </div>

              {date && (
                <div className="mb-4">
                  <p className="text-sm font-medium mb-3">Slots for {dayjs(date).format('MMM D, YYYY')}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {timeSlots.length > 0 ? (
                      timeSlots.map((slot) => {
                        const occupied = isSlotBooked(slot);
                        return (
                          <Button
                            key={slot}
                            type="button"
                            variant={selectedSlot === slot ? 'default' : 'outline'}
                            className={`text-xs h-9 ${
                              selectedSlot === slot
                                ? 'shadow-md shadow-primary/20'
                                : occupied
                                ? 'bg-amber-500/10 border-amber-500/30 text-amber-500 hover:bg-amber-500/20'
                                : 'bg-secondary/50 dark:bg-slate-900/50 hover:bg-secondary dark:hover:bg-slate-800 border-border/50'
                            }`}
                            onClick={() => setSelectedSlot(slot)}
                          >
                            {slot} {occupied ? '(Booked)' : ''}
                          </Button>
                        );
                      })
                    ) : (
                      <div className="col-span-2 text-sm text-center py-4 text-muted-foreground">
                        No more slots available today.
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="mb-4 space-y-1.5">
                <Label htmlFor="purpose" className="text-xs">Purpose</Label>
                <Input
                  id="purpose"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Enter meeting or usage purpose"
                />
              </div>

              {selectedSlotOccupied ? (
                <Button
                  className="w-full h-12 text-base font-semibold bg-amber-600 hover:bg-amber-500 text-white"
                  disabled={!selectedSlot || waitlistMutation.isPending}
                  onClick={() => waitlistMutation.mutate()}
                >
                  {waitlistMutation.isPending ? 'Joining Waitlist...' : 'Slot Taken — Join FIFO Waitlist'}
                </Button>
              ) : (
                <Button
                  className="w-full h-12 text-base font-semibold shadow-xl shadow-primary/20 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white border-0 transition-all duration-300"
                  disabled={!selectedSlot || bookMutation.isPending || resource.status === 'DECOMMISSIONED'}
                  onClick={() => bookMutation.mutate()}
                >
                  {bookMutation.isPending ? 'Confirming...' : 'Confirm Booking'}
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
