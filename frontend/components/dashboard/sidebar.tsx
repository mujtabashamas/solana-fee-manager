'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard,
  Vault,
  Activity,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const navigation = [
  {
    name: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    name: 'Vault Management',
    href: '/dashboard/vaults',
    icon: Vault,
  },
  {
    name: 'Operations',
    href: '/dashboard/operations',
    icon: Activity,
  },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  return (
    <div
      className={cn(
        'bg-card/50 backdrop-blur-sm border-r border-primary/20 transition-all duration-300 h-screen flex flex-col',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      <div className='flex flex-col h-full'>
        {/* Header */}
        <div className='flex h-16 items-center justify-between px-4 border-b border-primary/20'>
          {!collapsed && (
            <img src='/images/logo.png' alt='Logo' className='h-8 w-auto' />
          )}
          <Button
            variant='ghost'
            size='sm'
            onClick={() => setCollapsed(!collapsed)}
            className='text-muted-foreground hover:text-primary'
          >
            {collapsed ? (
              <ChevronRight className='h-4 w-4' />
            ) : (
              <ChevronLeft className='h-4 w-4' />
            )}
          </Button>
        </div>

        {/* Navigation */}
        <nav className='flex-1 space-y-2 p-4'>
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link key={item.name} href={item.href}>
                <Button
                  variant={isActive ? 'secondary' : 'ghost'}
                  className={cn(
                    'w-full justify-start',
                    collapsed ? 'px-2' : 'px-4',
                    isActive &&
                      'bg-primary/20 text-primary border border-primary/30'
                  )}
                >
                  <item.icon className='h-4 w-4' />
                  {!collapsed && <span className='ml-2'>{item.name}</span>}
                </Button>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
