import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { axiosInstance } from '@/api/axios';
import { useAuth } from '@/contexts/AuthContext';
import { Booking, PageResponse } from '@/types';
import { BookingDetailsDialog } from './components/BookingDetailsDialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, MapPin, Search } from 'lucide-react';
import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import { motion, AnimatePresence } from 'framer-motion';

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

export const BookingCalendarPage: React.FC = () => {
  const { user } = useAuth();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [search, setSearch] = useState('');

  const isAdminOrRM = user?.role === 'ADMIN' || user?.role === 'RESOURCE_MANAGER';
  // Use a larger size to ensure we get a good chunk of bookings for the calendar
  const endpoint = isAdminOrRM ? '/bookings?size=1000' : '/bookings/my-bookings?size=1000';

  const { data: bookingsPage, isLoading } = useQuery({
    queryKey: ['calendarBookings', endpoint],
    queryFn: async () => {
      const res = await axiosInstance.get<any>(endpoint);
      return res.data.data as PageResponse<Booking>;
    },
  });

  const allBookings = bookingsPage?.content || [];

  // Filter bookings for the selected date and search term
  const selectedDateBookings = useMemo(() => {
    if (!date) return [];
    const selectedDayjs = dayjs(date);
    return allBookings.filter((b) => {
      const bookingStart = dayjs(b.startTime);
      const isSameDay = bookingStart.isSame(selectedDayjs, 'day');
      
      const matchesSearch = b.resourceName?.toLowerCase().includes(search.toLowerCase()) || 
                            b.userName?.toLowerCase().includes(search.toLowerCase());
                            
      return isSameDay && matchesSearch;
    }).sort((a, b) => dayjs(a.startTime).valueOf() - dayjs(b.startTime).valueOf());
  }, [allBookings, date, search]);

  // Find days that have bookings for the calendar dots indicator
  const bookedDays = useMemo(() => {
    const days = new Set<string>();
    allBookings.forEach(b => {
      days.add(dayjs(b.startTime).format('YYYY-MM-DD'));
    });
    return Array.from(days).map(d => dayjs(d).toDate());
  }, [allBookings]);

  const handleSelectBooking = (booking: Booking) => {
    setSelectedBooking(booking);
    setIsDialogOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'CONFIRMED': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'CHECKED_IN': return 'bg-teal-500/10 text-teal-400 border-teal-500/20';
      case 'PENDING_APPROVAL': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'CANCELLED':
      case 'REJECTED':
      case 'AUTO_RELEASED': return 'bg-red-500/10 text-red-400 border-red-500/20 line-through opacity-70';
      case 'COMPLETED': return 'bg-blue-500/10 text-blue-500 dark:text-blue-400 border-blue-500/20';
      default: return 'bg-secondary/80 dark:bg-slate-500/10 text-muted-foreground border-border/50';
    }
  };

  const getStatusDot = (status: string) => {
    switch (status) {
      case 'CONFIRMED': return 'bg-emerald-400';
      case 'CHECKED_IN': return 'bg-teal-400';
      case 'PENDING_APPROVAL': return 'bg-amber-400';
      case 'CANCELLED':
      case 'REJECTED':
      case 'AUTO_RELEASED': return 'bg-red-400';
      case 'COMPLETED': return 'bg-blue-500 dark:bg-blue-400';
      default: return 'bg-muted-foreground';
    }
  };

  return (
    <div className="space-y-6 h-full flex flex-col pb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Booking Calendar</h1>
          <p className="text-muted-foreground mt-1">
            {isAdminOrRM ? 'View and manage all system resource bookings.' : 'View your upcoming resource bookings.'}
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input 
            type="text"
            placeholder="Filter bookings..."
            className="pl-9 pr-4 py-2 w-full bg-secondary/50 dark:bg-slate-900/50 border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-[600px]">
        {/* Left Column: Calendar Picker */}
        <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-6">
          <Card className="glass-card border-border shadow-xl overflow-hidden bg-background/40 dark:bg-slate-950/40">
            <CardContent className="p-0">
              <div className="p-4 flex justify-center border-b border-border/60 bg-secondary/20 dark:bg-slate-900/20">
                <CalendarComponent
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  modifiers={{ booked: bookedDays }}
                  modifiersStyles={{
                    booked: { fontWeight: 'bold' }
                  }}
                  modifiersClassNames={{
                    booked: 'after:content-[""] after:absolute after:bottom-1 after:left-1/2 after:-translate-x-1/2 after:w-1 after:h-1 after:bg-primary after:rounded-full relative'
                  }}
                  className="rounded-xl w-full flex justify-center text-foreground"
                />
              </div>
              <div className="p-4 space-y-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary" /> Days with bookings
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400" /> Confirmed
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-amber-400" /> Pending Approval
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Booking List */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col h-[600px]">
          <div className="flex items-center gap-3 mb-4 px-1">
            <Calendar className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold text-foreground">
              {date ? dayjs(date).format('dddd, MMMM D, YYYY') : 'Select a date'}
            </h2>
            <Badge variant="outline" className="ml-2 bg-secondary/50 dark:bg-slate-900/50 border-border">
              {selectedDateBookings.length} Bookings
            </Badge>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-4 w-full p-4 rounded-2xl bg-secondary/30 dark:bg-slate-900/30 border border-border">
                  <Skeleton className="w-16 h-16 rounded-xl" />
                  <div className="flex-1 space-y-2 py-1">
                    <Skeleton className="h-5 w-1/3" />
                    <Skeleton className="h-4 w-1/4" />
                  </div>
                </div>
              ))
            ) : selectedDateBookings.length > 0 ? (
              <AnimatePresence>
                {selectedDateBookings.map((booking, idx) => (
                  <motion.div
                    key={booking.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    onClick={() => handleSelectBooking(booking)}
                    className="group relative flex flex-col sm:flex-row gap-4 p-4 rounded-2xl bg-secondary/40 dark:bg-slate-900/40 border border-border/60 hover:bg-secondary/60 dark:hover:bg-slate-800/60 hover:border-border cursor-pointer transition-all duration-200 glass-card-hover"
                  >
                    {/* Time Column */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center sm:w-28 shrink-0 sm:border-r border-border/50 sm:pr-4 gap-2 sm:gap-1">
                      <div className="text-lg font-bold text-foreground">
                        {dayjs(booking.startTime).format('h:mm A')}
                      </div>
                      <div className="text-xs font-medium text-muted-foreground">
                        to {dayjs(booking.endTime).format('h:mm A')}
                      </div>
                    </div>

                    {/* Details Column */}
                    <div className="flex-1 flex flex-col justify-center min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="text-base font-bold text-foreground truncate group-hover:text-primary transition-colors">
                          {booking.resourceName}
                        </h3>
                        <Badge variant="outline" className={`shrink-0 ${getStatusColor(booking.status)}`}>
                          <div className={`w-1.5 h-1.5 rounded-full mr-1.5 ${getStatusDot(booking.status)}`} />
                          {booking.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground mt-1">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" />
                          <span className="truncate max-w-[150px]">{booking.resourceLocation || 'No location'}</span>
                        </div>
                        {isAdminOrRM && (
                          <div className="flex items-center gap-1.5 border-l border-border/50 pl-4">
                            <span className="truncate font-medium text-muted-foreground">{booking.userName}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            ) : (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center h-full text-center p-8 bg-secondary/20 dark:bg-slate-900/20 border border-border/50 rounded-2xl border-dashed"
              >
                <div className="w-16 h-16 mb-4 rounded-full bg-secondary/50 dark:bg-slate-800/50 flex items-center justify-center border border-border/50">
                  <Calendar className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-1">No bookings for this date</h3>
                <p className="text-muted-foreground max-w-sm">
                  There are no scheduled resources for {date ? dayjs(date).format('MMMM D') : 'this date'}.
                  {search && " Try clearing your search filter."}
                </p>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      <BookingDetailsDialog 
        booking={selectedBooking} 
        isOpen={isDialogOpen} 
        onClose={() => setIsDialogOpen(false)} 
      />
    </div>
  );
};
