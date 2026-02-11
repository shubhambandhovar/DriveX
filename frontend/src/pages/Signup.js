import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Car, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';

export default function Signup() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [searchParams] = useSearchParams();
  const defaultRole = searchParams.get('role') || 'user';

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: defaultRole, user_type: 'normal' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const update = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      const user = await register(form);
      toast.success(`Welcome to DriveX, ${user.name}!`);
      if (user.role === 'owner') navigate('/owner/dashboard');
      else navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20" data-testid="signup-page">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
            <Car className="w-7 h-7 text-primary" />
          </div>
          <h1 className="font-heading text-3xl font-bold">Create Account</h1>
          <p className="text-muted-foreground mt-2">Join DriveX and start your journey</p>
        </div>

        <div className="glass-card rounded-2xl p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label className="text-sm">Full Name</Label>
              <Input className="mt-1.5 h-12 bg-secondary/50 border-transparent focus:border-primary" placeholder="John Doe" required value={form.name} onChange={e => update('name', e.target.value)} data-testid="signup-name-input" />
            </div>
            <div>
              <Label className="text-sm">Email</Label>
              <Input type="email" className="mt-1.5 h-12 bg-secondary/50 border-transparent focus:border-primary" placeholder="you@example.com" required value={form.email} onChange={e => update('email', e.target.value)} data-testid="signup-email-input" />
            </div>
            <div>
              <Label className="text-sm">Phone Number</Label>
              <Input className="mt-1.5 h-12 bg-secondary/50 border-transparent focus:border-primary" placeholder="+91 98765 43210" required value={form.phone} onChange={e => update('phone', e.target.value)} data-testid="signup-phone-input" />
            </div>
            <div>
              <Label className="text-sm">Password</Label>
              <div className="relative mt-1.5">
                <Input type={showPassword ? 'text' : 'password'} className="h-12 bg-secondary/50 border-transparent focus:border-primary pr-12" placeholder="Min 6 characters" required value={form.password} onChange={e => update('password', e.target.value)} data-testid="signup-password-input" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm">I want to</Label>
                <Select value={form.role} onValueChange={v => update('role', v)}>
                  <SelectTrigger className="mt-1.5 h-12 bg-secondary/50 border-transparent" data-testid="signup-role-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">Rent Vehicles</SelectItem>
                    <SelectItem value="owner">List Vehicles</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm">Account Type</Label>
                <Select value={form.user_type} onValueChange={v => update('user_type', v)}>
                  <SelectTrigger className="mt-1.5 h-12 bg-secondary/50 border-transparent" data-testid="signup-type-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="normal">Regular</SelectItem>
                    <SelectItem value="student">Student</SelectItem>
                    {form.role === 'owner' && <SelectItem value="fleet">Fleet Owner</SelectItem>}
                    {form.role === 'owner' && <SelectItem value="individual">Individual Owner</SelectItem>}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button type="submit" disabled={loading} className="w-full h-12 rounded-full bg-primary hover:bg-primary/90 font-semibold mt-2" data-testid="signup-submit-btn">
              {loading ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link to="/login" className="text-primary hover:underline font-medium" data-testid="login-link">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
