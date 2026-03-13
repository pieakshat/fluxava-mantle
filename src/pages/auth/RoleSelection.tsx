import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Recycle, Building2, Heart, CheckCircle2, Check } from 'lucide-react';
import { UserRole } from '@/lib/supabase';
import Navigation from '@/components/Navigation';

const roles = [
  {
    id: 'recycler' as UserRole,
    title: 'Recycling Plant',
    icon: Recycle,
    accent: 'green',
    gradient: 'from-green-500 via-green-400 to-green-600',
    border: 'border-green-500',
    btn: 'bg-green-500 hover:bg-green-600 text-white',
    points: [
      'Register facility',
      'Record recycling activities',
      'Earn tradeable credits',
      'Join marketplace',
    ],
    description: 'Track and monetize your recycling operations.',
  },
  {
    id: 'company' as UserRole,
    title: 'Company',
    icon: Building2,
    accent: 'blue',
    gradient: 'from-blue-500 via-blue-400 to-blue-600',
    border: 'border-blue-500',
    btn: 'bg-blue-500 hover:bg-blue-600 text-white',
    points: [
      'Register business',
      'Declare plastic footprint',
      'Request credits',
      'Generate certificates',
    ],
    description: 'Measure and offset your plastic footprint.',
  },
  {
    id: 'ngo' as UserRole,
    title: 'NGO / Collector',
    icon: Heart,
    accent: 'rose',
    gradient: 'from-rose-500 via-pink-400 to-rose-600',
    border: 'border-rose-500',
    btn: 'bg-rose-500 hover:bg-rose-600 text-white',
    points: [
      'Register organization',
      'List plastics',
      'Add evidence',
      'Earn verified rewards',
    ],
    description: 'Collect plastics and earn verified rewards.',
  },
  {
    id: 'trader' as UserRole,
    title: 'Trader',
    icon: Building2, // You can swap for a more appropriate icon if available
    accent: 'amber',
    gradient: 'from-amber-500 via-yellow-400 to-amber-600',
    border: 'border-amber-500',
    btn: 'bg-amber-500 hover:bg-amber-600 text-white',
    points: [
      'Access DeFi features',
      'Trade plastic credits',
      'Earn yield and rewards',
      'Participate in PlasticFi',
    ],
    description: 'Trade, invest, and earn with plastic credits.',
  },
];

export default function RoleSelection() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<UserRole | null>(null);

  const handleRoleSelect = (role: UserRole) => {
    setSelected(role);
    setTimeout(() => navigate(`/signup?role=${role}`), 180);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navigation />
      <div className="flex items-center justify-center flex-1 px-4 pt-20 pb-20">
        <div className="w-full max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-2 block">Step 1 of 3 – Choose your role</span>
            <h1 className="text-3xl font-bold mb-2 text-white">Onboard to Fluxava</h1>
          </div>
          <div className="grid gap-8 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
            {roles.map((role) => {
              const Icon = role.icon;
              const isSelected = selected === role.id;
              return (
                <Card
                  key={role.id}
                  tabIndex={0}
                  role="button"
                  aria-label={`Sign up as ${role.title}`}
                  onClick={() => setSelected(role.id)}
                  onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && setSelected(role.id)}
                  className={`group flex flex-col justify-between h-full bg-[rgba(30,32,38,0.98)] border border-border/70 rounded-2xl shadow-lg transition-all duration-200 relative overflow-hidden ${isSelected ? `${role.border} border-2 shadow-xl` : ''}`}
                  style={{ minHeight: 420 }}
                >
                  {/* Selected badge */}
                  {isSelected && (
                    <div className={`absolute top-4 right-4 z-10 flex items-center gap-1 px-3 py-1 rounded-full bg-${role.accent}-600/90 text-white text-xs font-semibold shadow-md transition-all`}>
                      <Check className="w-4 h-4 mr-1" /> Selected
                    </div>
                  )}
                  <CardHeader className="flex flex-col items-center mb-0 pb-0 pt-8">
                    <div className="flex flex-col items-center justify-center w-full">
                      <div className={`mb-3 flex items-center justify-center`}>
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 bg-gradient-to-br ${role.gradient} ${isSelected ? 'scale-105 brightness-110 animate-gradient-move' : 'group-hover:scale-105 group-hover:brightness-110'}`}>
                          <Icon className="w-8 h-8 text-white drop-shadow-lg" />
                        </div>
                      </div>
                      <CardTitle className="text-xl font-semibold text-center leading-tight text-white whitespace-pre-line mb-1">
                        {role.title}
                      </CardTitle>
                      <div className="text-sm text-muted-foreground text-center mb-2 font-medium">
                        {role.description}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-col flex-1 justify-between px-6 pb-6">
                    <ul className="mb-6 mt-2 space-y-2 text-[0.98em] text-white/80 pl-0 min-h-[90px]">
                      {role.points.map((point, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <CheckCircle2 className={`w-4 h-4 ${isSelected ? `text-${role.accent}-400` : 'text-muted-foreground'}`} />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                    <Button
                      className={`w-full font-semibold rounded-md shadow-none border transition-all duration-150 ${isSelected ? `${role.btn} border-none` : `border border-border bg-transparent text-white hover:border-${role.accent}-500`} ${isSelected ? 'scale-105' : ''}`}
                      onClick={e => { e.stopPropagation(); handleRoleSelect(role.id); }}
                    >
                      Continue as {role.title.replace(/ \/ .+$/, '')}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <div className="text-center mt-12">
            <div className="flex flex-col items-center">
              <p className="text-sm text-muted-foreground mb-2">
                Already registered?
              </p>
              <Button variant="link" size="sm" className="mb-2" onClick={() => navigate('/login')}>
                Sign in
              </Button>
            </div>
            <div className="mt-8 text-xs text-muted-foreground">
              Admin accounts are reserved for internal use.
            </div>
          </div>
        </div>
      </div>
      {/* Animations for gradient shift */}
      <style>{`
        @keyframes gradient-move {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animate-gradient-move {
          background-size: 200% 200%;
          animation: gradient-move 2.5s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
