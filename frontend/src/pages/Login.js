import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Car, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}!`);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'owner') navigate('/owner/dashboard');
      else navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20" data-testid="login-page">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
            <Car className="w-7 h-7 text-primary" />
          </div>
          <h1 className="font-heading text-3xl font-bold">Welcome back</h1>
          <p className="text-muted-foreground mt-2">Sign in to your DriveX account</p>
        </div>

        <div className="glass-card rounded-2xl p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label htmlFor="email" className="text-sm">Email</Label>
              <Input
                id="email" type="email" required
                className="mt-1.5 h-12 bg-secondary/50 border-transparent focus:border-primary"
                placeholder="you@example.com"
                value={email} onChange={e => setEmail(e.target.value)}
                data-testid="login-email-input"
              />
            </div>
            <div>
              <Label htmlFor="password" className="text-sm">Password</Label>
              <div className="relative mt-1.5">
                <Input
                  id="password" type={showPassword ? 'text' : 'password'} required
                  className="h-12 bg-secondary/50 border-transparent focus:border-primary pr-12"
                  placeholder="Enter password"
                  value={password} onChange={e => setPassword(e.target.value)}
                  data-testid="login-password-input"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <Button type="submit" disabled={loading} className="w-full h-12 rounded-full bg-primary hover:bg-primary/90 font-semibold" data-testid="login-submit-btn">
              {loading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            Don't have an account?{' '}
            <Link to="/signup" className="text-primary hover:underline font-medium" data-testid="signup-link">Create one</Link>
          </div>
        </div>

        <div className="mt-6 glass-card rounded-xl p-4">
          <p className="text-xs text-muted-foreground mb-2 font-medium">Demo Credentials:</p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              { label: 'Admin', email: 'admin@drivex.com' },
              { label: 'User', email: 'rahul@test.com' },
              { label: 'Owner', email: 'vikram@test.com' },
              { label: 'Student', email: 'priya@test.com' },
            ].map(c => (
              <button
                key={c.email}
                type="button"
                onClick={() => { setEmail(c.email); setPassword(c.label === 'Admin' ? 'admin123' : 'test123'); }}
                className="text-left px-3 py-2 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
                data-testid={`demo-${c.label.toLowerCase()}`}
              >
                <span className="text-muted-foreground">{c.label}</span>
                <br />
                <span className="text-foreground">{c.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
