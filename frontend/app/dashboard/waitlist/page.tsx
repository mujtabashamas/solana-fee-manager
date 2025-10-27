import { WaitlistSection } from '@/components/dashboard/waitlist-section';
import { WatchlistHeader } from '@/components/dashboard/watchlist-header';

export default function WaitlistPage() {
  return (
    <div className='space-y-6'>
      <WatchlistHeader title='Waitlist' />
      <WaitlistSection />
    </div>
  );
}
