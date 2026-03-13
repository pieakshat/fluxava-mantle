import { Recycle, Twitter, ArrowUpRight } from "lucide-react";
import { Button } from "./ui/button";
import { useNavigate } from "react-router-dom";

const Footer = () => {
  const navigate = useNavigate();

  const footerLinks = {
    platform: [
      { name: "Features", action: () => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' }) },
      { name: "PlasticFi", action: () => navigate('/plasticfi') },
      { name: "How It Works", action: () => document.getElementById('workflow')?.scrollIntoView({ behavior: 'smooth' }) },
    ],
    resources: [
      { name: "Make an Impact", action: () => navigate('/role-selection') },
      { name: "Documentation", action: () => { } },
      { name: "Support", action: () => { } },
    ],
    legal: [
      { name: "Privacy Policy", action: () => { } },
      { name: "Terms of Service", action: () => { } },
      { name: "Contact", action: () => { } },
    ],
  };

  return (
    <footer className="relative w-full mt-auto border-t border-border">
      <div className="container-breathe">
        <div className="py-16">
          {/* Main Footer Content */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 mb-12">
            {/* Brand Section */}
            <div className="lg:col-span-5 space-y-6">
              <div className="flex items-center gap-2.5 group cursor-pointer" onClick={() => navigate('/')}>
                <span className="font-semibold text-xl text-white">Fluxava</span>
              </div>
              <p className="text-muted-foreground text-sm leading-relaxed max-w-sm">
                Making plastic recycling profitable, verifiable, and investable through blockchain technology and NFT-backed plastic credits.
              </p>
              <div className="flex items-center gap-3">
                <a
                  href="https://twitter.com/fluxava"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-lg border border-border hover:bg-secondary flex items-center justify-center transition-colors duration-200 group"
                >
                  <Twitter className="w-4 h-4 text-muted-foreground group-hover:text-white transition-colors" />
                </a>
                <Button
                  onClick={() => navigate('/role-selection')}
                  className="btn-primary group"
                >
                  Get Started
                  <ArrowUpRight className="w-4 h-4 ml-1 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </Button>
              </div>
            </div>

            {/* Platform Links */}
            <div className="lg:col-span-2 space-y-4">
              <h4 className="font-semibold text-sm uppercase tracking-wider text-white">Platform</h4>
              <ul className="space-y-3">
                {footerLinks.platform.map((link) => (
                  <li key={link.name}>
                    <button
                      onClick={link.action}
                      className="text-sm text-muted-foreground hover:text-white transition-colors duration-200 flex items-center gap-1 group"
                    >
                      <span>{link.name}</span>
                      <ArrowUpRight className="w-3 h-3 opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Resources Links */}
            <div className="lg:col-span-2 space-y-4">
              <h4 className="font-semibold text-sm uppercase tracking-wider text-white">Resources</h4>
              <ul className="space-y-3">
                {footerLinks.resources.map((link) => (
                  <li key={link.name}>
                    <button
                      onClick={link.action}
                      className="text-sm text-muted-foreground hover:text-white transition-colors duration-200 flex items-center gap-1 group"
                    >
                      <span>{link.name}</span>
                      <ArrowUpRight className="w-3 h-3 opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Legal Links */}
            <div className="lg:col-span-3 space-y-4">
              <h4 className="font-semibold text-sm uppercase tracking-wider text-white">Legal</h4>
              <ul className="space-y-3">
                {footerLinks.legal.map((link) => (
                  <li key={link.name}>
                    <button
                      onClick={link.action}
                      className="text-sm text-muted-foreground hover:text-white transition-colors duration-200 flex items-center gap-1 group"
                    >
                      <span>{link.name}</span>
                      <ArrowUpRight className="w-3 h-3 opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} Fluxava. All rights reserved.
            </p>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                Built with <span className="text-primary">♥</span> for the planet
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
