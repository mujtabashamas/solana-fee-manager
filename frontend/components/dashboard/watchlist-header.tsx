'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search } from 'lucide-react';
import { AddWatchlistDialog } from './add-watchlist-dialog';

export function WatchlistHeader({ title }: { title: string }) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  return (
    <div className='flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0'>
      <div>
        <h1 className='text-3xl font-bold text-foreground'>Access {title}</h1>
        <p className='text-muted-foreground'>Manage your access {title}</p>
      </div>

      {/* <div className='flex items-center space-x-4'>
        <div className='relative'>
          <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4' />
          <Input
            placeholder='Search watchlist...'
            className='pl-10 w-64 bg-background/50 border-primary/20 focus:border-primary'
          />
        </div>
        <Button
          onClick={() => setIsAddDialogOpen(true)}
          className='bg-primary hover:bg-primary/90 text-primary-foreground'
        >
          <Plus className='h-4 w-4 mr-2' />
          Add Item
        </Button>
      </div> */}

      <AddWatchlistDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
      />
    </div>
  );
}
