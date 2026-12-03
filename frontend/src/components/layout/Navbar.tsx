import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Bell, Search, LogOut, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosInstance as api } from '@/api/axios';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

interface Notification {
  id: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  read?: boolean;
  createdAt: string;
}

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const queryClient = useQueryClient();

  const { data: notificationsData } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await api.get('/notifications?size=10');
      return res.data?.data?.content as Notification[] || [];
    },
    refetchInterval: 30000 // poll every 30s
  });

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: async () => {
      const res = await api.get('/notifications/unread-count');
      return res.data?.data as number || 0;
    },
    refetchInterval: 30000
  });

  const markAllAsRead = useMutation({
    mutationFn: async () => {
      await api.post('/notifications/read-all');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
  });

  const notifications = notificationsData || [];

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/resources?search=${encodeURIComponent(trimmed)}` : '/resources');
  };

  return (
    <header className="h-16 bg-background/80 border-b border-border backdrop-blur-md sticky top-0 z-30 px-6 flex items-center justify-between">
      <form onSubmit={handleGlobalSearch} className="flex items-center gap-3 w-96">
        <div className="relative w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search resources by name or location..."
            className="w-full pl-10 bg-secondary/60 dark:bg-slate-800/60 border-border/60"
          />
        </div>
      </form>

      <div className="flex items-center gap-4">
        <ThemeToggle />
        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-secondary dark:hover:bg-slate-800 rounded-lg transition relative"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary ring-2 ring-background" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-popover border border-border rounded-xl shadow-2xl p-4 z-50">
              <div className="flex items-center justify-between border-b border-border pb-2 mb-3">
                <h3 className="font-semibold text-sm text-foreground">Notifications</h3>
                {unreadCount > 0 && (
                  <span 
                    onClick={() => markAllAsRead.mutate()}
                    className="text-xs text-primary font-medium cursor-pointer flex items-center gap-1 hover:underline"
                  >
                    <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                  </span>
                )}
              </div>
              <div className="space-y-2.5 text-sm max-h-64 overflow-y-auto hide-scrollbar">
                {notifications.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-4">No notifications yet.</p>
                ) : (
                  notifications.map((notif) => {
                    const isRead = notif.isRead ?? notif.read ?? false;
                    return (
                    <div 
                      key={notif.id} 
                      className={`p-2.5 rounded-lg border ${isRead ? 'bg-background border-border/40 opacity-70' : 'bg-secondary/50 dark:bg-slate-800/50 border-border'}`}
                    >
                      <p className={`font-medium text-xs mb-0.5 ${isRead ? 'text-foreground' : 'text-primary'}`}>
                        {notif.title}
                      </p>
                      <p className="text-xs text-muted-foreground">{notif.message}</p>
                      <span className="text-[10px] text-muted-foreground/70">{dayjs(notif.createdAt).fromNow()}</span>
                    </div>
                  );})
                )}
              </div>
            </div>
          )}
        </div>

        <div className="h-6 w-px bg-border" />

        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-muted-foreground hidden md:inline">{user?.email}</span>
          <Button
            variant="destructive"
            size="sm"
            onClick={logout}
            className="flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden md:inline">Logout</span>
          </Button>
        </div>
      </div>
    </header>
  );
};
