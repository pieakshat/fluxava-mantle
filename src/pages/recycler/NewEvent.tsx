import { Layout } from '@/components/shared/Layout';
import { NewRecyclingEventForm } from '@/components/recycler/NewRecyclingEventForm';
import { useNavigate } from 'react-router-dom';

export default function NewRecyclingEvent() {
  const navigate = useNavigate();

  const handleSuccess = () => {
    // Navigate back to overview after successful submission
    navigate('/recycler/overview');
  };

  return (
    <Layout title="New Recycling Event">
      <div className="max-w-4xl mx-auto">
        <NewRecyclingEventForm onSuccess={handleSuccess} />
      </div>
    </Layout>
  );
}