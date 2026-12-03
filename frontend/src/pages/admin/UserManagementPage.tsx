import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosInstance } from '@/api/axios';
import { PageResponse, User, UserRole } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Shield, UserCheck, UserX } from 'lucide-react';

export const UserManagementPage: React.FC = () => {
  const queryClient = useQueryClient();

  const { data: usersPage, isLoading } = useQuery({
    queryKey: ['adminUsers'],
    queryFn: async () => {
      const res = await axiosInstance.get<any>('/admin/users?size=50');
      return res.data.data as PageResponse<User>;
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, role, isActive }: { id: number; role?: UserRole; isActive?: boolean }) => {
      const res = await axiosInstance.put(`/admin/users/${id}/role`, { role, isActive });
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(data?.message || 'User updated successfully');
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update user');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">User Management</h1>
        <p className="text-muted-foreground mt-1 text-sm">Manage corporate user roles and account activation status.</p>
      </div>

      <Card className="glass-card">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase bg-secondary/50 dark:bg-slate-900/50 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Department</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      <td className="px-4 py-3"><Skeleton className="h-5 w-40" /></td>
                      <td className="px-4 py-3"><Skeleton className="h-5 w-24" /></td>
                      <td className="px-4 py-3"><Skeleton className="h-8 w-32" /></td>
                      <td className="px-4 py-3"><Skeleton className="h-5 w-16" /></td>
                      <td className="px-4 py-3"><Skeleton className="h-8 w-20 ml-auto" /></td>
                    </tr>
                  ))
                ) : usersPage?.content && usersPage.content.length > 0 ? (
                  usersPage.content.map((u) => (
                    <tr key={u.id} className="hover:bg-secondary/30 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3 max-w-[220px]">
                        <div className="font-medium text-foreground truncate">{u.fullName}</div>
                        <div className="text-xs text-muted-foreground truncate">{u.email}</div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{u.departmentName || 'Unassigned'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <Shield className="w-4 h-4 text-primary shrink-0" />
                          <select
                            value={u.role}
                            onChange={(e) =>
                              updateUserMutation.mutate({ id: u.id, role: e.target.value as UserRole })
                            }
                            disabled={updateUserMutation.isPending}
                            className="h-8 rounded-md border border-input bg-background px-2 text-xs font-medium"
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="RESOURCE_MANAGER">RESOURCE_MANAGER</option>
                            <option value="EMPLOYEE">EMPLOYEE</option>
                          </select>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant="outline"
                          className={
                            u.isActive
                              ? 'border-emerald-500/50 text-emerald-400 bg-emerald-500/10'
                              : 'border-red-500/50 text-red-400 bg-red-500/10'
                          }
                        >
                          {u.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={updateUserMutation.isPending}
                          onClick={() => updateUserMutation.mutate({ id: u.id, isActive: !u.isActive })}
                          className={u.isActive ? 'text-destructive border-destructive/30 hover:bg-destructive/10' : 'text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/10'}
                        >
                          {u.isActive ? (
                            <>
                              <UserX className="w-3.5 h-3.5 mr-1.5" /> Deactivate
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5 mr-1.5" /> Activate
                            </>
                          )}
                        </Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
