import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { axiosInstance } from '@/api/axios';
import { Resource, PageResponse, ResourceCategory } from '@/types';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, MapPin, Users, Heart } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

const CATEGORIES: ResourceCategory[] = ['MEETING_ROOM', 'LAPTOP', 'PROJECTOR', 'VEHICLE', 'WORKSTATION'];

export const ResourcesPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const initialCategory = searchParams.get('category') as ResourceCategory | null;
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<ResourceCategory | null>(
    initialCategory && CATEGORIES.includes(initialCategory) ? initialCategory : null
  );
  const navigate = useNavigate();

  React.useEffect(() => {
    const paramSearch = searchParams.get('search') || '';
    const paramCat = searchParams.get('category') as ResourceCategory | null;
    if (paramSearch) {
      setSearch(paramSearch);
      setDebouncedSearch(paramSearch);
    }
    if (paramCat && CATEGORIES.includes(paramCat)) {
      setSelectedCategory(paramCat);
    }
  }, [searchParams]);

  // Debounce search manually for now
  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: resourcesPage, isLoading } = useQuery({
    queryKey: ['resources', debouncedSearch, selectedCategory],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (debouncedSearch) params.append('search', debouncedSearch);
      if (selectedCategory) params.append('category', selectedCategory);
      params.append('size', '12');
      const res = await axiosInstance.get<any>(`/resources?${params.toString()}`);
      return res.data.data as PageResponse<Resource>;
    },
  });

  return (
    <div className="space-y-8 animate-enter">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-foreground">Resources</h1>
          <p className="text-muted-foreground mt-1 text-sm">Discover and book premium corporate spaces and hardware.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto mt-4 md:mt-0">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name, location..." 
              className="pl-9 h-11 bg-secondary/50 dark:bg-slate-900/50 border-border/50 rounded-xl w-full"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {(user?.role === 'ADMIN' || user?.role === 'RESOURCE_MANAGER') && (
            <Button 
              className="h-11 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold shadow-lg shadow-emerald-500/20 whitespace-nowrap"
              onClick={() => navigate('/admin/resources')}
            >
              Manage Resources
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pb-2">
        <Button
          variant={selectedCategory === null ? 'default' : 'outline'}
          className={`rounded-full text-xs h-8 ${selectedCategory === null ? 'bg-primary text-primary-foreground' : 'bg-secondary/50 dark:bg-slate-900/50 border-border/50'}`}
          onClick={() => setSelectedCategory(null)}
        >
          All
        </Button>
        {CATEGORIES.map(category => (
          <Button
            key={category}
            variant={selectedCategory === category ? 'default' : 'outline'}
            className={`rounded-full text-xs h-8 ${selectedCategory === category ? 'bg-primary text-primary-foreground' : 'bg-secondary/50 dark:bg-slate-900/50 border-border/50'}`}
            onClick={() => setSelectedCategory(category)}
          >
            {category.replace('_', ' ')}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {isLoading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="overflow-hidden bg-secondary/40 dark:bg-slate-900/40 border-border">
              <Skeleton className="h-48 w-full rounded-none" />
              <CardContent className="p-4 space-y-3">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))
        ) : resourcesPage?.content && resourcesPage.content.length > 0 ? (
          resourcesPage.content.map((resource, i) => (
            <motion.div 
              key={resource.id} 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card 
                className="group overflow-hidden glass-card glass-card-hover border-border/60 rounded-2xl cursor-pointer"
                onClick={() => navigate(`/resources/${resource.id}`)}
              >
                <div className="relative h-48 overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent z-10" />
                  <img 
                    src={resource.imageUrl || `/images/${resource.category}.jpg`} 
                    alt={resource.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80';
                    }}
                  />
                  <div className="absolute top-3 right-3 z-20">
                    <Button
                      size="icon"
                      variant="secondary"
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                      className="w-8 h-8 rounded-full bg-black/40 backdrop-blur hover:bg-black/60 text-white border-0"
                    >
                      <Heart className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="absolute bottom-3 left-3 z-20">
                    <Badge variant="outline" className="bg-black/50 backdrop-blur border-white/20 text-white">
                      {resource.category.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
                
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg text-foreground truncate pr-2">{resource.name}</h3>
                    <div className="flex items-center gap-1 text-xs font-medium text-blue-400 bg-blue-500/10 px-2 py-1 rounded-md">
                      <Users className="w-3 h-3" />
                      {resource.capacity}
                    </div>
                  </div>
                  <div className="flex items-center text-xs text-muted-foreground mb-3">
                    <MapPin className="w-3.5 h-3.5 mr-1" />
                    <span className="truncate">{resource.location}</span>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {resource.amenities?.slice(0, 3).map((amenity, idx) => (
                      <Badge key={idx} variant="secondary" className="text-[10px] bg-secondary/60 dark:bg-slate-800/60 text-muted-foreground hover:bg-secondary/80 dark:hover:bg-slate-700/80 rounded-md">
                        {amenity}
                      </Badge>
                    ))}
                    {(resource.amenities?.length || 0) > 3 && (
                      <Badge variant="secondary" className="text-[10px] bg-secondary/60 dark:bg-slate-800/60 text-muted-foreground rounded-md">
                        +{(resource.amenities?.length || 0) - 3}
                      </Badge>
                    )}
                  </div>
                </CardContent>
                <CardFooter className="p-4 pt-0">
                  <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl font-semibold shadow-lg shadow-primary/25">
                    Book Now
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          ))
        ) : (
          <div className="col-span-full py-20 text-center">
            <h3 className="text-xl font-semibold text-foreground mb-2">No resources found</h3>
            <p className="text-muted-foreground">Try adjusting your search criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
};
