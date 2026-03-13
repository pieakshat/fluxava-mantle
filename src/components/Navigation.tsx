import { useState, useEffect } from "react";
import { Recycle, Menu, X } from "lucide-react";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { useNavigate, useLocation } from "react-router-dom";
import { WalletConnect } from "./wallet/WalletConnect";

const Navigation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Check if we're on a dashboard page
  const isDashboardPage = location.pathname.includes('/recycler/') ||
    location.pathname.includes('/company/') ||
    location.pathname.includes('/ngo/') ||
    location.pathname.includes('/admin/') ||
    location.pathname.includes('/trader/');

  // Check if we're on a trader page (for wallet visibility)
  const isTraderPage = location.pathname.includes('/trader/') ||
    location.pathname.includes('/plasticfi');

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const navItems = [
    { name: "Features", href: "#features", onClick: () => scrollToSection('features') },
    { name: "How It Works", href: "#workflow", onClick: () => scrollToSection('workflow') },
    { name: "Testimonials", href: "#testimonials", onClick: () => scrollToSection('testimonials') },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${isScrolled
        ? "py-2"
        : "py-3"
        }`}
    >
      <div className="container-breathe">
        <nav
          className={`glass-card transition-shadow duration-200 ${isScrolled ? "shadow-lg" : "shadow-card"
            }`}
        >
          <div className="flex items-center justify-between h-16 px-6">
            {/* Logo */}
            <div
              className="flex items-center gap-2.5 cursor-pointer group"
              onClick={() => navigate('/')}
            >
              <span className="font-semibold text-lg">Fluxava</span>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-1">
              {!isDashboardPage && navItems.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    if (item.onClick) {
                      item.onClick();
                    }
                  }}
                  className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/50 rounded-lg transition-colors"
                >
                  {item.name}
                </a>
              ))}
            </div>

            {/* Right Side Actions */}
            <div className="hidden md:flex items-center gap-3">
              {isTraderPage && <WalletConnect />}
              <Button
                onClick={() => navigate('/role-selection')}
                className="btn-primary"
              >
                Get Started
              </Button>
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden">
              <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="hover:bg-secondary/50"
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="right"
                  className="glass-card w-[85vw] sm:w-[400px] border-l border-border"
                >
                  <div className="flex flex-col h-full">
                    {/* Mobile Header */}
                    <div className="flex items-center justify-between pb-6 border-b border-border">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
                          <Recycle className="w-5 h-5 text-primary-foreground" />
                        </div>
                        <span className="font-semibold text-lg text-white">Fluxava</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="hover:bg-secondary/50"
                      >
                        <X className="h-5 w-5" />
                      </Button>
                    </div>

                    {/* Mobile Nav Items */}
                    <div className="flex flex-col gap-2 py-6">
                      {!isDashboardPage && navItems.map((item) => (
                        <a
                          key={item.name}
                          href={item.href}
                          className="px-4 py-3 text-base text-muted-foreground hover:text-white hover:bg-secondary rounded-lg transition-colors duration-200"
                          onClick={(e) => {
                            e.preventDefault();
                            setIsMobileMenuOpen(false);
                            if (item.onClick) {
                              item.onClick();
                            }
                          }}
                        >
                          {item.name}
                        </a>
                      ))}
                    </div>

                    {/* Mobile Actions */}
                    <div className="mt-auto space-y-3 pt-6 border-t border-border">
                      {isTraderPage && (
                        <div className="mb-4">
                          <WalletConnect />
                        </div>
                      )}
                      <Button
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          navigate('/role-selection');
                        }}
                        className="w-full btn-primary group"
                      >
                        Get Started
                      </Button>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
};

export default Navigation;
