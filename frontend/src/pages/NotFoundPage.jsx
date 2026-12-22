import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const NotFoundPage = () => (
  <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-[#F4F6FB] dark:bg-navy-950">
    <div className="w-16 h-16 rounded-2xl bg-violet-500/15 text-violet-500 flex items-center justify-center mb-5">
      <Compass className="w-8 h-8" />
    </div>
    <h1 className="text-5xl font-extrabold text-slate-900 dark:text-white">404</h1>
    <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 mb-6 max-w-sm">
      The page you are looking for does not exist or has been moved.
    </p>
    <Link to="/">
      <Button>Return to Dashboard</Button>
    </Link>
  </div>
);
