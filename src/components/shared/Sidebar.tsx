import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Package,
  History,
  ShoppingCart,
  Store,
  FileText,
  Send,
  CreditCard,
  Truck,
  List,
  Users,
  CheckCircle,
  Coins,
  BarChart3,
  Settings,
  Sparkles,
  Zap,
} from 'lucide-react';

interface SidebarProps {
  role: string;
  className?: string;
}

interface MenuItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  highlight?: boolean;
}

interface MenuSection {
  label?: string;
  items: MenuItem[];
}

const roleMenuSections: Record<string, MenuSection[]> = {
  recycler: [
    {
      label: 'Main',
      items: [
        { title: 'Overview', href: '/recycler/overview', icon: LayoutDashboard },
        { title: 'New Event', href: '/recycler/new-event', icon: Package },
        { title: 'Credit History', href: '/recycler/credit-history', icon: History },
      ]
    },
    {
      label: 'Marketplace',
      items: [
        { title: 'Offset Requests', href: '/recycler/offset-requests', icon: ShoppingCart },
        { title: 'NGO Marketplace', href: '/recycler/ngo-marketplace', icon: Store },
      ]
    }
  ],
  company: [
    {
      label: 'Main',
      items: [
        { title: 'Overview', href: '/company/overview', icon: LayoutDashboard },
        { title: 'Declare Output', href: '/company/declare-output', icon: FileText },
        { title: 'Request Offsets', href: '/company/request-offset', icon: Send },
        { title: 'My Credits', href: '/company/purchased-credits', icon: CreditCard },
      ]
    }
  ],
  ngo: [
    {
      label: 'Main',
      items: [
        { title: 'Overview', href: '/ngo/overview', icon: LayoutDashboard },
        { title: 'List Plastic', href: '/ngo/list-plastic', icon: List },
        { title: 'Requests', href: '/ngo/requests', icon: Truck },
        { title: 'Deliveries', href: '/ngo/delivery-tracker', icon: Package },
      ]
    }
  ],
  admin: [
    {
      label: 'Dashboard',
      items: [
        { title: 'Overview', href: '/admin/overview', icon: LayoutDashboard },
        { title: 'Users', href: '/admin/users', icon: Users },
        { title: 'Verification', href: '/admin/verification', icon: CheckCircle },
      ]
    },
    {
      label: 'Operations',
      items: [
        { title: 'Minting', href: '/admin/minting', icon: Coins },
        { title: 'Reports', href: '/admin/reports', icon: BarChart3 },
        { title: 'Storage', href: '/admin/storage', icon: Settings },
      ]
    }
  ],
  trader: [
    {
      label: 'Main',
      items: [
        { title: 'Overview', href: '/trader/overview', icon: LayoutDashboard },
      ]
    },
    {
      label: 'DeFi',
      items: [
        { title: 'PlasticFi', href: '/plasticfi', icon: Sparkles, highlight: true },
      ]
    }
  ],
};

const roleGradients: Record<string, string> = {
  recycler: 'from-emerald-500 to-teal-600',
  company: 'from-blue-500 to-indigo-600',
  ngo: 'from-purple-500 to-pink-600',
  admin: 'from-orange-500 to-red-600',
  trader: 'from-cyan-500 to-blue-600',
};

const roleColors: Record<string, string> = {
  recycler: 'text-emerald-500',
  company: 'text-blue-500',
  ngo: 'text-purple-500',
  admin: 'text-orange-500',
  trader: 'text-cyan-500',
};

export function Sidebar({ role, className }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const menuSections = roleMenuSections[role] || [];
  const gradient = roleGradients[role] || roleGradients.recycler;
  const roleColor = roleColors[role] || roleColors.recycler;

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className={cn('flex flex-col h-full', className)}>
      {/* Role Header - Compact */}
      <div className="px-4 pt-4 pb-2">
        <div className={cn(
          'flex items-center gap-3 px-3 py-2 rounded-xl',
          'bg-gradient-to-r',
          gradient
        )}>
          <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur flex items-center justify-center">
            <Zap className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white capitalize">{role}</p>
            <p className="text-[10px] text-white/70 uppercase tracking-wider">Dashboard</p>
          </div>
        </div>
      </div>

      {/* Navigation - Sectioned */}
      <ScrollArea className="flex-1 px-3">
        <nav className="py-2 space-y-4">
          {menuSections.map((section, sectionIdx) => (
            <div key={sectionIdx}>
              {/* Section Label */}
              {section.label && (
                <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
                  {section.label}
                </p>
              )}

              {/* Section Items */}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <button
                      key={item.href}
                      onClick={() => navigate(item.href)}
                      className={cn(
                        'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium',
                        'transition-all duration-150 group relative',
                        active
                          ? 'bg-primary/10 text-primary shadow-sm'
                          : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60',
                        item.highlight && !active && roleColor
                      )}
                    >
                      {/* Active indicator - left accent */}
                      {active && (
                        <div className={cn(
                          'absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full',
                          `bg-gradient-to-b ${gradient}`
                        )} />
                      )}

                      <item.icon className={cn(
                        'h-[18px] w-[18px] shrink-0 transition-all duration-150',
                        active && 'text-primary',
                        item.highlight && !active && roleColor,
                        'group-hover:scale-105'
                      )} />

                      <span className="flex-1 text-left truncate">{item.title}</span>

                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground font-bold px-1.5">
                          {item.badge}
                        </span>
                      )}

                      {item.highlight && !active && (
                        <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </ScrollArea>

      {/* Bottom Section - Network Status */}
      <div className="p-4 border-t border-border/20">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-secondary/40">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs text-muted-foreground">Mantle Sepolia</span>
          <span className="ml-auto text-[10px] text-muted-foreground/60">Active</span>
        </div>
      </div>
    </div>
  );
}


