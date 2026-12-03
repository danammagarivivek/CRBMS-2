import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosInstance } from '@/api/axios';
import { Resource, PageResponse } from '@/types';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus, Edit2, Trash2, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { ResourceFormDialog } from './components/ResourceFormDialog';

export const ResourceManagementPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<Resource | null>(null);
  const queryClient = useQueryClient();

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: resourcesPage, isLoading } = useQuery({
    queryKey: ['adminResources', debouncedSearch],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (debouncedSearch) params.append('search', debouncedSearch);
      params.append('size', '50');
      const res = await axiosInstance.get<any>(`/resources?${params.toString()}`);
      return res.data.data as PageResponse<Resource>;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await axiosInstance.delete(`/resources/${id}`);
    },
    onSuccess: () => {
      toast.success('Resource deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['adminResources'] });
      queryClient.invalidateQueries({ queryKey: ['resources'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete resource');
    }
  });

  const handleEdit = (resource: Resource) => {
    setEditingResource(resource);
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setEditingResource(null);
    setIsFormOpen(true);
  };

  const handleDelete = (id: number) => {
    if (window.confirm('Are you sure you want to delete this resource?')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Resource Management</h1>
          <p className="text-muted-foreground mt-1 text-sm">Add, edit, or remove corporate resources.</p>
        </div>
        <Button onClick={handleCreate} className="bg-primary text-primary-foreground shadow-lg shadow-primary/20">
          <Plus className="w-4 h-4 mr-2" /> Add Resource
        </Button>
      </div>

      <Card className="glass-card">
        <CardContent className="p-0">
          <div className="p-4 border-b border-border bg-secondary/30 dark:bg-slate-900/30">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search resources..." 
                className="pl-9 h-10 bg-background"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase bg-secondary/50 dark:bg-slate-900/50 text-muted-foreground">
                <tr>
                  <th className="px-6 py-4 font-medium">Resource Name</th>
                  <th className="px-6 py-4 font-medium">Category</th>
                  <th className="px-6 py-4 font-medium">Location</th>
                  <th className="px-6 py-4 font-medium text-center">Capacity</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      <td className="px-6 py-4"><Skeleton className="h-5 w-32" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-5 w-24" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-5 w-24" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-5 w-8 mx-auto" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-5 w-20" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-8 w-16 ml-auto" /></td>
                    </tr>
                  ))
                ) : resourcesPage?.content && resourcesPage.content.length > 0 ? (
                  resourcesPage.content.map(resource => (
                    <tr key={resource.id} className="hover:bg-secondary/30 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-4 font-medium text-foreground">
                        {resource.name}
                        {resource.requiresApproval && <span className="ml-2 text-[10px] text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded">Approval Req</span>}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="outline" className="bg-secondary/50 dark:bg-slate-900/50">
                          {resource.category.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">{resource.location}</td>
                      <td className="px-6 py-4 text-center">{resource.capacity}</td>
                      <td className="px-6 py-4">
                        <Badge variant="outline" className={
                          resource.status === 'AVAILABLE' ? 'border-emerald-500/50 text-emerald-400 bg-emerald-500/10' :
                          resource.status === 'IN_USE' ? 'border-blue-500/50 text-blue-400 bg-blue-500/10' :
                          'border-red-500/50 text-red-400 bg-red-500/10'
                        }>
                          {resource.status.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(resource)} className="h-8 w-8 text-muted-foreground hover:text-primary">
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(resource.id)} disabled={deleteMutation.isPending} className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                      No resources found. Click "Add Resource" to create one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <ResourceFormDialog 
        isOpen={isFormOpen} 
        onClose={() => setIsFormOpen(false)} 
        resourceToEdit={editingResource} 
      />
    </div>
  );
};
