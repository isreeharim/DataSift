import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg text-center">
      <p className="text-6xl font-bold text-brand">404</p>
      <p className="text-muted">This page could not be found.</p>
      <Link to="/app">
        <Button>Back to dashboard</Button>
      </Link>
    </div>
  );
}
