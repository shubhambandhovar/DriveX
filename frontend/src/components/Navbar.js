import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger, DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Car, User, LogOut, LayoutDashboard, Settings, Menu, X } from 'lucide-react';
import { useState } from 'react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-nav" data-testid="navbar">
      <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5" data-testid="logo-link">
          <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
            <Car className="w-5 h-5 text-white" />
          </div>
          <span className="font-heading text-xl font-bold text-foreground tracking-tight">DriveX</span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          <Link to="/search" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="nav-explore">Explore</Link>
          {user?.role === 'owner' && (
            <Link to="/owner/dashboard" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="nav-owner">Owner Panel</Link>
          )}
          {(user?.role === 'admin' || user?.role === 'super_admin') && (
            <Link to="/admin" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="nav-admin">Admin</Link>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full" data-testid="user-menu-trigger">
                  <Avatar className="h-10 w-10 border-2 border-primary/30">
                    <AvatarFallback className="bg-primary/20 text-primary font-heading font-semibold">
                      {user.name?.[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-card border-border">
                <div className="px-3 py-2">
                  <p className="text-sm font-medium font-heading">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/dashboard')} data-testid="menu-dashboard">
                  <LayoutDashboard className="mr-2 h-4 w-4" /> Dashboard
                </DropdownMenuItem>
                {user.role === 'owner' && (
                  <DropdownMenuItem onClick={() => navigate('/owner/dashboard')} data-testid="menu-owner">
                    <Car className="mr-2 h-4 w-4" /> Owner Panel
                  </DropdownMenuItem>
                )}
                {(user.role === 'admin' || user.role === 'super_admin') && (
                  <DropdownMenuItem onClick={() => navigate('/admin')} data-testid="menu-admin">
                    <Settings className="mr-2 h-4 w-4" /> Admin Panel
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => { logout(); navigate('/'); }} data-testid="menu-logout">
                  <LogOut className="mr-2 h-4 w-4" /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={() => navigate('/login')} className="text-sm" data-testid="nav-login">Log in</Button>
              <Button onClick={() => navigate('/signup')} className="rounded-full px-6 text-sm bg-primary hover:bg-primary/90" data-testid="nav-signup">Sign up</Button>
            </div>
          )}
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileOpen(!mobileOpen)} data-testid="mobile-menu-toggle">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden glass-heavy px-4 py-4 space-y-3">
          <Link to="/search" className="block text-sm text-muted-foreground hover:text-foreground py-2" onClick={() => setMobileOpen(false)}>Explore Vehicles</Link>
          {user?.role === 'owner' && <Link to="/owner/dashboard" className="block text-sm text-muted-foreground hover:text-foreground py-2" onClick={() => setMobileOpen(false)}>Owner Panel</Link>}
          {user?.role === 'admin' && <Link to="/admin" className="block text-sm text-muted-foreground hover:text-foreground py-2" onClick={() => setMobileOpen(false)}>Admin Panel</Link>}
          {user && <Link to="/dashboard" className="block text-sm text-muted-foreground hover:text-foreground py-2" onClick={() => setMobileOpen(false)}>Dashboard</Link>}
        </div>
      )}
    </nav>
  );
}
