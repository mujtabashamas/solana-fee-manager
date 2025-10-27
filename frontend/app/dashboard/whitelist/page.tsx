import { WatchlistTable } from '@/components/dashboard/watchlist-table';
import { WatchlistHeader } from '@/components/dashboard/watchlist-header';
import { WhitelistSection } from '@/components/dashboard/whitelist-section';

export default function WatchlistPage() {
  return (
    <div className='space-y-6'>
      <WatchlistHeader title='Whitelist' />
      <WhitelistSection />
    </div>
  );
}
