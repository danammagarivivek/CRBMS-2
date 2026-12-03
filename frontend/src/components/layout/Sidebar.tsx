import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard,
  Boxes,
  CalendarDays,
  CheckCircle2,
  BarChart3,
  Users,
  Building2,
  Wrench,
  ShieldCheck,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const role = user?.role || 'EMPLOYEE';

  const navItems = [
    { title: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'RESOURCE_MANAGER', 'EMPLOYEE'] },
    { title: 'Resources', path: '/resources', icon: Boxes, roles: ['ADMIN', 'RESOURCE_MANAGER', 'EMPLOYEE'] },
    { title: 'Booking Calendar', path: '/booking-calendar', icon: CalendarDays, roles: ['ADMIN', 'RESOURCE_MANAGER', 'EMPLOYEE'] },
    { title: 'Pending Approvals', path: '/approvals', icon: CheckCircle2, roles: ['ADMIN', 'RESOURCE_MANAGER'] },
    { title: 'Maintenance', path: '/maintenance', icon: Wrench, roles: ['ADMIN', 'RESOURCE_MANAGER'] },
    { title: 'Analytics', path: '/analytics', icon: BarChart3, roles: ['ADMIN', 'RESOURCE_MANAGER'] },
    { title: 'User Management', path: '/users', icon: Users, roles: ['ADMIN'] },
  ];

  const filteredItems = navItems.filter((item) => item.roles.includes(role));

  return (
    <aside className="w-64 bg-background border-r border-border flex flex-col h-screen sticky top-0">
      <div className="p-6 border-b border-border flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
          <Building2 className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-bold text-lg tracking-tight text-foreground leading-none">CRBMS</h1>
          <span className="text-xs font-medium text-muted-foreground">Enterprise Suite</span>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto hide-scrollbar">
        <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Main Navigation
        </div>
        {filteredItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-primary/15 text-primary border border-primary/30 shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60 dark:hover:bg-slate-800/60'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.title}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border bg-secondary/20 dark:bg-slate-950/40">
        <div className="flex items-center gap-3 px-2 py-2">
          <Avatar className="h-9 w-9 border-2 border-primary/20">
            <AvatarFallback className="bg-primary/10 text-primary font-semibold">{user?.fullName?.split(' ')[0].charAt(0) || 'U'}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">
              {user ? user.fullName : 'User'}
            </p>
            <div className="flex items-center gap-1 text-xs text-primary font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="capitalize">{role.replace('_', ' ')}</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
