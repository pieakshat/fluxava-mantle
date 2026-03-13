import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface DashboardStats {
  totalProcessed: number;
  creditsMinted: number;
  creditsSold: number;
  creditsReserved: number;
  pendingVerifications: number;
  monthlyTarget: number;
  monthlyProgress: number;
}

export default function RecyclerDashboard() {
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect to the new overview page
    navigate('/recycler/overview', { replace: true });
  }, [navigate]);

  return null;
}
