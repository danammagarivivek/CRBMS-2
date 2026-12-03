import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosInstance } from '@/api/axios';
import { Resource } from '@/types';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const resourceSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  category: z.enum(['MEETING_ROOM', 'LAPTOP', 'PROJECTOR', 'VEHICLE', 'WORKSTATION']),
  location: z.string().min(1, 'Location is required'),
  capacity: z.coerce.number().min(1, 'Capacity must be at least 1'),
  description: z.string().optional(),
  requiresApproval: z.boolean().default(false),
  status: z.enum(['AVAILABLE', 'IN_USE', 'UNDER_MAINTENANCE', 'DECOMMISSIONED']).default('AVAILABLE'),
});

type ResourceFormValues = z.infer<typeof resourceSchema>;

interface ResourceFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  resourceToEdit?: Resource | null;
}

export const ResourceFormDialog: React.FC<ResourceFormDialogProps> = ({ isOpen, onClose, resourceToEdit }) => {
  const queryClient = useQueryClient();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ResourceFormValues>({
    resolver: zodResolver(resourceSchema),
    defaultValues: {
      name: '',
      category: 'MEETING_ROOM',
      location: '',
      capacity: 1,
      description: '',
      requiresApproval: false,
      status: 'AVAILABLE',
    }
  });

  useEffect(() => {
    if (resourceToEdit) {
      reset({
        name: resourceToEdit.name,
        category: resourceToEdit.category,
        location: resourceToEdit.location,
        capacity: resourceToEdit.capacity,
        description: resourceToEdit.description || '',
        requiresApproval: resourceToEdit.requiresApproval,
        status: resourceToEdit.status,
      });
    } else {
      reset({
        name: '',
        category: 'MEETING_ROOM',
        location: '',
        capacity: 1,
        description: '',
        requiresApproval: false,
        status: 'AVAILABLE',
      });
    }
  }, [resourceToEdit, isOpen, reset]);

  const mutation = useMutation({
    mutationFn: async (data: ResourceFormValues) => {
      if (resourceToEdit) {
        await axiosInstance.put(`/resources/${resourceToEdit.id}`, data);
      } else {
        await axiosInstance.post('/resources', data);
      }
    },
    onSuccess: () => {
      toast.success(`Resource ${resourceToEdit ? 'updated' : 'created'} successfully`);
      queryClient.invalidateQueries({ queryKey: ['resources'] });
      queryClient.invalidateQueries({ queryKey: ['adminResources'] });
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to save resource');
    }
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-popover border border-border w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-border flex justify-between items-center bg-secondary/20 dark:bg-slate-900/50">
          <h2 className="text-xl font-bold text-foreground">
            {resourceToEdit ? 'Edit Resource' : 'Add New Resource'}
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            &times;
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto">
          <form id="resource-form" onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Resource Name</Label>
              <Input id="name" {...register('name')} placeholder="e.g. Conference Room Alpha" />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <select 
                  id="category" 
                  {...register('category')}
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="MEETING_ROOM">Meeting Room</option>
                  <option value="LAPTOP">Laptop</option>
                  <option value="PROJECTOR">Projector</option>
                  <option value="VEHICLE">Vehicle</option>
                  <option value="WORKSTATION">Workstation</option>
                </select>
                {errors.category && <p className="text-xs text-destructive">{errors.category.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <select 
                  id="status" 
                  {...register('status')}
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="AVAILABLE">Available</option>
                  <option value="IN_USE">In Use</option>
                  <option value="UNDER_MAINTENANCE">Under Maintenance</option>
                  <option value="DECOMMISSIONED">Decommissioned</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input id="location" {...register('location')} placeholder="e.g. 1st Floor, Wing A" />
                {errors.location && <p className="text-xs text-destructive">{errors.location.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="capacity">Capacity</Label>
                <Input id="capacity" type="number" {...register('capacity')} placeholder="1" />
                {errors.capacity && <p className="text-xs text-destructive">{errors.capacity.message}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <textarea 
                id="description" 
                {...register('description')} 
                placeholder="Description of the resource..." 
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none" 
              />
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <input type="checkbox" id="requiresApproval" {...register('requiresApproval')} className="w-4 h-4 rounded border-border bg-background text-primary focus:ring-primary focus:ring-offset-background" />
              <Label htmlFor="requiresApproval" className="cursor-pointer font-normal text-muted-foreground">Require manager approval for bookings</Label>
            </div>
          </form>
        </div>

        <div className="p-6 border-t border-border bg-secondary/20 dark:bg-slate-900/50 flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="resource-form" disabled={mutation.isPending} className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-primary/20">
            {mutation.isPending ? 'Saving...' : (resourceToEdit ? 'Update Resource' : 'Create Resource')}
          </Button>
        </div>
      </div>
    </div>
  );
};
