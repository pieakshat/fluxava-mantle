import { useSearchParams } from 'react-router-dom';
import { UserRole } from '@/lib/supabase';
import Navigation from '@/components/Navigation';
import { RecyclerSignupForm } from '@/components/auth/RecyclerSignupForm';
import { CompanySignupForm } from '@/components/auth/CompanySignupForm';
import { NGOSignupForm } from '@/components/auth/NGOSignupForm';
import { TraderSignupForm } from '@/components/auth/TraderSignupForm';

export default function Signup() {
  const [searchParams] = useSearchParams();
  const role = (searchParams.get('role') as UserRole) || 'recycler';

  const renderForm = () => {
    switch (role) {
      case 'recycler':
        return <RecyclerSignupForm />;
      case 'company':
        return <CompanySignupForm />;
      case 'ngo':
        return <NGOSignupForm />;
      case 'trader':
        return <TraderSignupForm />;
      default:
        return <RecyclerSignupForm />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="flex items-center justify-center p-4 pt-32">
        {renderForm()}
      </div>
    </div>
  );
}
