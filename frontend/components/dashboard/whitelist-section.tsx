'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Trash2, Plus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface WhitelistData {
  data: string[];
  message: string;
  error: string | null;
}

export function WhitelistSection() {
  const [whitelist, setWhitelist] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [newEmail, setNewEmail] = useState('');
  const [addingEmail, setAddingEmail] = useState(false);
  const [removingEmail, setRemovingEmail] = useState<string | null>(null);

  // Fetch whitelist data
  const fetchWhitelist = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/whitelist');

      if (!response.ok) {
        throw new Error(`Failed to fetch whitelist: ${response.status}`);
      }

      const data: WhitelistData = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      // Ensure data.data is an array, fallback to empty array if not
      const whitelistData = Array.isArray(data.data) ? data.data : [];
      setWhitelist(whitelistData);
    } catch (error) {
      console.error('Error fetching whitelist:', error);
      toast.error('Failed to load whitelist');
      setWhitelist([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  // Add email to whitelist
  const addToWhitelist = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newEmail || !newEmail.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }

    try {
      setAddingEmail(true);

      const response = await fetch('/api/whitelist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: newEmail,
          action: 'add',
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to add email: ${response.status}`);
      }

      const data: WhitelistData = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      // Ensure data.data is an array, fallback to empty array if not
      const whitelistData = Array.isArray(data.data) ? data.data : [];
      setWhitelist(whitelistData);
      setNewEmail('');
      toast.success('Email added to whitelist');

      // Refresh the whitelist to ensure we have the latest data
      await fetchWhitelist();
    } catch (error) {
      console.error('Error adding to whitelist:', error);
      toast.error('Failed to add email to whitelist');
    } finally {
      setAddingEmail(false);
    }
  };

  // Remove email from whitelist
  const removeFromWhitelist = async (email: string) => {
    try {
      setRemovingEmail(email);

      const response = await fetch('/api/whitelist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          action: 'remove',
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to remove email: ${response.status}`);
      }

      const data: WhitelistData = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      // Ensure data.data is an array, fallback to empty array if not
      const whitelistData = Array.isArray(data.data) ? data.data : [];
      setWhitelist(whitelistData);
      toast.success('Email removed from whitelist');

      // Refresh the whitelist to ensure we have the latest data
      await fetchWhitelist();
    } catch (error) {
      console.error('Error removing from whitelist:', error);
      toast.error('Failed to remove email from whitelist');
    } finally {
      setRemovingEmail(null);
    }
  };

  // Load whitelist on component mount
  useEffect(() => {
    fetchWhitelist();
  }, []);

  return (
    <Card className='bg-card/50 backdrop-blur-sm border-primary/20 mt-6'>
      <CardHeader>
        <CardTitle className='text-foreground'>Email Whitelist</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={addToWhitelist} className='flex space-x-2 mb-6'>
          <div className='flex-1'>
            <Label htmlFor='email' className='sr-only'>
              Email Address
            </Label>
            <Input
              id='email'
              placeholder='Enter email address'
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className='bg-background/50 border-primary/20 focus:border-primary'
              disabled={addingEmail}
            />
          </div>
          <Button
            type='submit'
            disabled={addingEmail || !newEmail}
            className='bg-primary hover:bg-primary/90 text-primary-foreground'
          >
            {addingEmail ? (
              <>
                <Loader2 className='h-4 w-4 mr-2 animate-spin' />
                Adding...
              </>
            ) : (
              <>
                <Plus className='h-4 w-4 mr-2' />
                Add Email
              </>
            )}
          </Button>
        </form>

        {loading ? (
          <div className='flex justify-center items-center py-8'>
            <Loader2 className='h-8 w-8 animate-spin text-primary' />
          </div>
        ) : Array.isArray(whitelist) && whitelist.length === 0 ? (
          <div className='text-center py-8 text-muted-foreground'>
            No emails in whitelist
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email Address</TableHead>
                <TableHead className='w-[100px]'>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {whitelist.map((email) => (
                <TableRow key={email}>
                  <TableCell>{email}</TableCell>
                  <TableCell>
                    <Button
                      variant='ghost'
                      size='sm'
                      onClick={() => removeFromWhitelist(email)}
                      disabled={removingEmail === email}
                      className='text-destructive hover:text-destructive/90 hover:bg-destructive/10'
                    >
                      {removingEmail === email ? (
                        <Loader2 className='h-4 w-4 animate-spin' />
                      ) : (
                        <Trash2 className='h-4 w-4' />
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
