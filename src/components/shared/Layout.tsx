import { ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Menu } from 'lucide-react';
import { ModernNavbar } from './ModernNavbar';
import { ModernSidebar } from './ModernSidebar';
import { Sheet, SheetContent } from '@/components/ui/sheet';

interface LayoutProps {
  children: ReactNode;
  title?: string;
  showSidebar?: boolean;
}

export const Layout = ({ children, title, showSidebar = true }: LayoutProps) => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Modern Navbar */}
      <ModernNavbar />

      <div className="flex">
        {/* Desktop Sidebar */}
        {showSidebar && <ModernSidebar />}

        {/* Mobile Sidebar */}
        {showSidebar && (
          <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
            <SheetContent side="left" className="p-0 w-64">
              <ModernSidebar />
            </SheetContent>
          </Sheet>
        )}

        {/* Main Content */}
        <main className="flex-1 overflow-x-hidden">
          <div className="container-breathe py-6">
            {title && (
              <div className="mb-6">
                <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
              </div>
            )}
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Menu Button - Fixed */}
      {showSidebar && (
        <Button
          variant="default"
          size="icon"
          className="lg:hidden fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg z-40"
          onClick={() => setMobileSidebarOpen(true)}
        >
          <Menu className="h-6 w-6" />
        </Button>
      )}
    </div>
  );
};
