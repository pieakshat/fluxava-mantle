import { ReactNode } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
    LayoutDashboard, Recycle, Package, TrendingUp, FileText,
    Users, Shield, Coins, ArrowRightLeft, Clock, Leaf, Building2,
    Gift, Truck, BarChart3, Settings, ChevronRight
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

interface NavItem {
    title: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    badgeVariant?: 'default' | 'secondary' | 'destructive' | 'outline';
}

interface NavSection {
    title: string;
    items: NavItem[];
}

export function ModernSidebar() {
    const location = useLocation();
    const { profile } = useAuth();

    const getNavSections = (): NavSection[] => {
        const role = profile?.role;

        switch (role) {
            case 'recycling_plant':
            case 'recycler':
                return [
                    {
                        title: 'Overview',
                        items: [
                            { title: 'Dashboard', href: '/recycler/overview', icon: LayoutDashboard },
                            { title: 'New Event', href: '/recycler/new-event', icon: Recycle, badge: 'New' },
                        ],
                    },
                    {
                        title: 'Credits',
                        items: [
                            { title: 'Credit History', href: '/recycler/credit-history', icon: Coins },
                            { title: 'Offset Requests', href: '/recycler/offset-requests', icon: FileText },
                        ],
                    },
                    {
                        title: 'Marketplace',
                        items: [
                            { title: 'NGO Marketplace', href: '/recycler/ngo-marketplace', icon: Gift },
                        ],
                    },
                ];

            case 'company':
                return [
                    {
                        title: 'Overview',
                        items: [
                            { title: 'Dashboard', href: '/company/overview', icon: LayoutDashboard },
                            { title: 'Declare Output', href: '/company/declare-output', icon: Package },
                        ],
                    },
                    {
                        title: 'Credits',
                        items: [
                            { title: 'Request Offset', href: '/company/request-offset', icon: Leaf },
                            { title: 'Purchased Credits', href: '/company/purchased-credits', icon: Coins },
                        ],
                    },
                ];

            case 'ngo':
                return [
                    {
                        title: 'Overview',
                        items: [
                            { title: 'Dashboard', href: '/ngo/overview', icon: LayoutDashboard },
                            { title: 'List Plastic', href: '/ngo/list-plastic', icon: Package },
                        ],
                    },
                    {
                        title: 'Operations',
                        items: [
                            { title: 'Requests', href: '/ngo/requests', icon: FileText },
                            { title: 'Delivery Tracker', href: '/ngo/delivery-tracker', icon: Truck },
                        ],
                    },
                ];

            case 'admin':
                return [
                    {
                        title: 'Overview',
                        items: [
                            { title: 'Dashboard', href: '/admin/overview', icon: LayoutDashboard },
                            { title: 'User Management', href: '/admin/user-management', icon: Users },
                        ],
                    },
                    {
                        title: 'Operations',
                        items: [
                            { title: 'Verification Queue', href: '/admin/verification-queue', icon: Shield, badge: '3' },
                            { title: 'Minting Center', href: '/admin/minting-center', icon: Coins },
                        ],
                    },
                    {
                        title: 'Analytics',
                        items: [
                            { title: 'Reports', href: '/admin/reports', icon: BarChart3 },
                            { title: 'Storage', href: '/admin/storage', icon: Package },
                        ],
                    },
                ];

            case 'trader':
                return [
                    {
                        title: 'Portfolio',
                        items: [
                            { title: 'Overview', href: '/trader/overview', icon: LayoutDashboard },
                        ],
                    },
                    {
                        title: 'PlasticFi',
                        items: [
                            { title: 'Markets', href: '/plasticfi', icon: TrendingUp },
                            { title: 'Green Vault', href: '/plasticfi/vault', icon: Shield },
                            { title: 'Staking', href: '/plasticfi/staking', icon: Coins },
                            { title: 'Swap', href: '/plasticfi/amm', icon: ArrowRightLeft },
                            { title: 'Futures', href: '/plasticfi/futures', icon: Clock },
                        ],
                    },
                ];

            default:
                return [];
        }
    };

    const navSections = getNavSections();

    return (
        <aside className="hidden lg:flex flex-col w-64 border-r border-border/40 bg-background/95 backdrop-blur-xl">
            <div className="flex-1 overflow-y-auto py-6 px-3">
                <nav className="space-y-6">
                    {navSections.map((section, idx) => (
                        <div key={idx} className="space-y-1">
                            {/* Section Title */}
                            <h4 className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                                {section.title}
                            </h4>

                            {/* Section Items */}
                            <div className="space-y-0.5">
                                {section.items.map((item) => {
                                    const Icon = item.icon;
                                    const isActive = location.pathname === item.href;

                                    return (
                                        <Link
                                            key={item.href}
                                            to={item.href}
                                            className={cn(
                                                'group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all',
                                                isActive
                                                    ? 'bg-primary/10 text-primary shadow-sm'
                                                    : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'
                                            )}
                                        >
                                            <Icon className={cn(
                                                'h-4 w-4 transition-transform group-hover:scale-110',
                                                isActive && 'text-primary'
                                            )} />
                                            <span className="flex-1">{item.title}</span>

                                            {item.badge && (
                                                <Badge
                                                    variant={item.badgeVariant || 'secondary'}
                                                    className="h-5 px-1.5 text-[10px]"
                                                >
                                                    {item.badge}
                                                </Badge>
                                            )}

                                            {isActive && (
                                                <div className="w-1 h-1 rounded-full bg-primary animate-pulse" />
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>

                            {/* Separator between sections */}
                            {idx < navSections.length - 1 && (
                                <Separator className="my-3 bg-border/40" />
                            )}
                        </div>
                    ))}
                </nav>
            </div>

            {/* Bottom Section - Settings */}
            <div className="p-3 border-t border-border/40">
                <Link
                    to="/settings"
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-secondary/50 hover:text-foreground transition-all group"
                >
                    <Settings className="h-4 w-4 transition-transform group-hover:rotate-90" />
                    <span>Settings</span>
                </Link>
            </div>
        </aside>
    );
}
