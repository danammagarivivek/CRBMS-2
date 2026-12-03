import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { axiosInstance } from '@/api/axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar as CalendarIcon, CheckCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Booking, PageResponse } from '@/types';
import dayjs from 'dayjs';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: myBookings, isLoading } = useQuery({
    queryKey: ['myBookings'],
    queryFn: async () => {
      const res = await axiosInstance.get<any>('/bookings/my-bookings?size=5');
      return res.data.data as PageResponse<Booking>;
    },
  });

  const { data: pendingApprovals } = useQuery({
    queryKey: ['pendingApprovals'],
    queryFn: async () => {
      const res = await axiosInstance.get<any>('/bookings?status=PENDING_APPROVAL&size=50');
      return res.data.data as PageResponse<Booking>;
    },
    enabled: user?.role === 'ADMIN' || user?.role === 'RESOURCE_MANAGER',
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Welcome back, {user?.fullName?.split(' ')[0]}
        </h1>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Bookings</CardTitle>
            <CalendarIcon className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{myBookings?.totalElements || 0}</div>
            <p className="text-xs text-muted-foreground">Your total resource reservations</p>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
            <CheckCircle className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingApprovals?.totalElements || 0}</div>
            <p className="text-xs text-muted-foreground">Action required</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 glass-card">
          <CardHeader>
            <CardTitle>Upcoming Bookings</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {[1,2,3].map(i => (
                  <div key={i} className="animate-pulse flex space-x-4">
                    <div className="rounded-full bg-muted h-10 w-10"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded w-3/4"></div>
                      <div className="h-4 bg-muted rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : myBookings?.content && myBookings.content.length > 0 ? (
              <div className="space-y-4">
                {myBookings.content.map(booking => (
                  <div key={booking.id} className="flex items-center p-3 rounded-lg bg-secondary/40 dark:bg-slate-800/40 border border-border/50 hover:bg-secondary/60 dark:hover:bg-slate-800/60 transition-colors">
                    <div className="mr-4 w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center border border-primary/30">
                      <CalendarIcon className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-semibold text-foreground">{booking.resourceName || 'Unknown Resource'}</h4>
                      <p className="text-xs text-muted-foreground">{dayjs(booking.startTime).format('MMM D, YYYY • h:mm A')} - {dayjs(booking.endTime).format('h:mm A')}</p>
                    </div>
                    <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
                      {booking.status}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No upcoming bookings.</p>
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="col-span-3 glass-card">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div
              onClick={() => navigate('/resources?category=MEETING_ROOM')}
              className="p-4 rounded-lg border border-border hover:bg-secondary/50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
            >
              <h4 className="text-sm font-semibold text-primary mb-1">Book a Meeting Room</h4>
              <p className="text-xs text-muted-foreground">Find an available room for your next sync.</p>
            </div>
            <div
              onClick={() => navigate('/resources?category=LAPTOP')}
              className="p-4 rounded-lg border border-border hover:bg-secondary/50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
            >
              <h4 className="text-sm font-semibold text-accent-foreground mb-1">Request a Laptop</h4>
              <p className="text-xs text-muted-foreground">Borrow hardware for temporary use.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
