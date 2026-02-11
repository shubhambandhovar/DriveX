import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { CalendarDays, MapPin, Car, Wallet, User, FileCheck, XCircle, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import api from '@/lib/api';
import { toast } from 'sonner';
import { format } from 'date-fns';

const statusColors = {
  pending: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  confirmed: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  active: 'bg-green-500/10 text-green-500 border-green-500/20',
  completed: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  cancelled: 'bg-red-500/10 text-red-500 border-red-500/20',
};

const statusIcons = {
  pending: Clock, confirmed: CheckCircle, active: Car,
  completed: CheckCircle, cancelled: XCircle,
};

export default function UserDashboard() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [kycData, setKycData] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [kycForm, setKycForm] = useState({ document_type: 'aadhaar', document_number: '' });

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name || '', phone: user.phone || '' });
      Promise.all([
        api.get('/bookings').then(r => setBookings(r.data)),
        api.get('/kyc/status').then(r => setKycData(r.data)),
        api.get('/wallet').then(r => setWallet(r.data)),
        api.get('/payments/history').then(r => setPayments(r.data)),
      ]).finally(() => setLoading(false));
    }
  }, [user]);

  const handleCancelBooking = async (id) => {
    try {
      await api.put(`/bookings/${id}/cancel`, { reason: 'User cancelled' });
      toast.success('Booking cancelled');
      const res = await api.get('/bookings');
      setBookings(res.data);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to cancel');
    }
  };

  const handleUpdateProfile = async () => {
    try {
      await api.put('/users/profile', profileForm);
      await refreshUser();
      toast.success('Profile updated');
    } catch (err) {
      toast.error('Failed to update profile');
    }
  };

  const handleSubmitKYC = async () => {
    if (!kycForm.document_number) { toast.error('Enter document number'); return; }
    try {
      await api.post('/kyc/submit', kycForm);
      toast.success('KYC document submitted for review');
      const res = await api.get('/kyc/status');
      setKycData(res.data);
      setKycForm({ document_type: 'aadhaar', document_number: '' });
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit');
    }
  };

  const kycProgress = kycData?.documents?.length
    ? Math.round((kycData.documents.filter(d => d.status === 'approved').length / Math.max(kycData.documents.length, 2)) * 100)
    : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-8" data-testid="user-dashboard">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome back, {user?.name}</p>
        </div>
        <Badge variant="outline" className={`capitalize ${user?.kyc_status === 'approved' ? 'text-green-500 border-green-500/30' : 'text-amber-500 border-amber-500/30'}`}>
          KYC: {user?.kyc_status}
        </Badge>
      </div>

      <Tabs defaultValue="bookings" className="space-y-6">
        <TabsList className="bg-card border border-border" data-testid="dashboard-tabs">
          <TabsTrigger value="bookings" data-testid="tab-bookings"><CalendarDays className="w-4 h-4 mr-2" />Bookings</TabsTrigger>
          <TabsTrigger value="profile" data-testid="tab-profile"><User className="w-4 h-4 mr-2" />Profile</TabsTrigger>
          <TabsTrigger value="kyc" data-testid="tab-kyc"><FileCheck className="w-4 h-4 mr-2" />KYC</TabsTrigger>
          <TabsTrigger value="wallet" data-testid="tab-wallet"><Wallet className="w-4 h-4 mr-2" />Wallet</TabsTrigger>
        </TabsList>

        {/* Bookings Tab */}
        <TabsContent value="bookings" data-testid="bookings-content">
          {loading ? (
            <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-24 bg-card rounded-xl animate-pulse" />)}</div>
          ) : bookings.length === 0 ? (
            <div className="text-center py-16">
              <Car className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-heading text-xl font-semibold">No bookings yet</h3>
              <p className="text-muted-foreground mt-2">Start exploring vehicles and make your first booking</p>
              <Button className="mt-4 rounded-full bg-primary" onClick={() => navigate('/search')}>Browse Vehicles</Button>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map(b => {
                const StatusIcon = statusIcons[b.status] || Clock;
                return (
                  <div key={b.id} className="glass-card rounded-xl p-5 flex flex-col md:flex-row gap-4" data-testid={`booking-${b.id}`}>
                    {b.vehicle_image && (
                      <img src={b.vehicle_image} alt="" className="w-full md:w-32 h-20 object-cover rounded-lg" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-heading font-semibold truncate">{b.vehicle_title}</h3>
                        <Badge className={`${statusColors[b.status]} capitalize shrink-0`}>
                          <StatusIcon className="w-3 h-3 mr-1" />{b.status}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
                        <span>{format(new Date(b.start_date), 'MMM dd')} - {format(new Date(b.end_date), 'MMM dd, yyyy')}</span>
                        <span>{b.days} day{b.days > 1 ? 's' : ''}</span>
                        <span className="capitalize">{b.booking_type?.replace('_', ' ')}</span>
                      </div>
                      <div className="flex items-center justify-between mt-3">
                        <span className="font-semibold text-primary">{'\u20B9'}{b.total_amount?.toLocaleString('en-IN')}</span>
                        {(b.status === 'pending' || b.status === 'confirmed') && (
                          <Button variant="outline" size="sm" className="rounded-full text-destructive border-destructive/30 hover:bg-destructive/10"
                            onClick={() => handleCancelBooking(b.id)} data-testid={`cancel-booking-${b.id}`}>
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* Profile Tab */}
        <TabsContent value="profile" data-testid="profile-content">
          <div className="glass-card rounded-2xl p-6 max-w-lg space-y-5">
            <h3 className="font-heading text-lg font-semibold">Edit Profile</h3>
            <div>
              <Label className="text-sm">Name</Label>
              <Input className="mt-1.5 h-11 bg-secondary/50 border-transparent" value={profileForm.name} onChange={e => setProfileForm({...profileForm, name: e.target.value})} data-testid="profile-name-input" />
            </div>
            <div>
              <Label className="text-sm">Email</Label>
              <Input className="mt-1.5 h-11 bg-secondary/50 border-transparent opacity-60" value={user?.email || ''} disabled />
            </div>
            <div>
              <Label className="text-sm">Phone</Label>
              <Input className="mt-1.5 h-11 bg-secondary/50 border-transparent" value={profileForm.phone} onChange={e => setProfileForm({...profileForm, phone: e.target.value})} data-testid="profile-phone-input" />
            </div>
            <div>
              <Label className="text-sm">Role</Label>
              <Input className="mt-1.5 h-11 bg-secondary/50 border-transparent opacity-60 capitalize" value={user?.role || ''} disabled />
            </div>
            <Button onClick={handleUpdateProfile} className="rounded-full bg-primary hover:bg-primary/90" data-testid="save-profile-btn">Save Changes</Button>
          </div>
        </TabsContent>

        {/* KYC Tab */}
        <TabsContent value="kyc" data-testid="kyc-content">
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading text-lg font-semibold">KYC Status</h3>
                <Badge variant="outline" className={`capitalize ${user?.kyc_status === 'approved' ? 'text-green-500 border-green-500/30' : 'text-amber-500 border-amber-500/30'}`}>
                  {user?.kyc_status}
                </Badge>
              </div>
              <Progress value={kycProgress} className="h-2" />
              <p className="text-xs text-muted-foreground mt-2">{kycProgress}% complete</p>
            </div>

            {/* Submitted Documents */}
            {kycData?.documents?.length > 0 && (
              <div className="glass-card rounded-2xl p-6">
                <h3 className="font-heading font-semibold mb-4">Submitted Documents</h3>
                <div className="space-y-3">
                  {kycData.documents.map(doc => (
                    <div key={doc.id} className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileCheck className="w-5 h-5 text-primary" />
                        <span className="text-sm capitalize">{doc.document_type.replace('_', ' ')}</span>
                      </div>
                      <Badge className={`${statusColors[doc.status]} capitalize text-xs`}>{doc.status}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Submit New */}
            <div className="glass-card rounded-2xl p-6 max-w-lg">
              <h3 className="font-heading font-semibold mb-4">Submit Document</h3>
              <div className="space-y-4">
                <div>
                  <Label className="text-sm">Document Type</Label>
                  <Select value={kycForm.document_type} onValueChange={v => setKycForm({...kycForm, document_type: v})}>
                    <SelectTrigger className="mt-1.5 h-11 bg-secondary/50 border-transparent" data-testid="kyc-doc-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="aadhaar">Aadhaar Card</SelectItem>
                      <SelectItem value="driving_licence">Driving Licence</SelectItem>
                      <SelectItem value="student_id">Student ID</SelectItem>
                      <SelectItem value="address_proof">Address Proof</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm">Document Number</Label>
                  <Input className="mt-1.5 h-11 bg-secondary/50 border-transparent" placeholder="Enter document number" value={kycForm.document_number} onChange={e => setKycForm({...kycForm, document_number: e.target.value})} data-testid="kyc-doc-number" />
                  <p className="text-xs text-muted-foreground mt-1">Document numbers are encrypted and stored securely</p>
                </div>
                <Button onClick={handleSubmitKYC} className="rounded-full bg-primary hover:bg-primary/90" data-testid="submit-kyc-btn">Submit for Verification</Button>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Wallet Tab */}
        <TabsContent value="wallet" data-testid="wallet-content">
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-8">
              <p className="text-sm text-muted-foreground">Wallet Balance</p>
              <p className="text-4xl font-bold font-heading text-primary mt-2" data-testid="wallet-balance">
                {'\u20B9'}{wallet?.balance?.toLocaleString('en-IN') || '0'}
              </p>
            </div>
            <div className="glass-card rounded-2xl p-6">
              <h3 className="font-heading font-semibold mb-4">Transaction History</h3>
              {payments.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No transactions yet</p>
              ) : (
                <div className="space-y-3">
                  {payments.map(p => (
                    <div key={p.id} className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                      <div>
                        <p className="text-sm font-medium capitalize">{p.type} Payment</p>
                        <p className="text-xs text-muted-foreground">{p.transaction_id}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-sm">{'\u20B9'}{p.amount?.toLocaleString('en-IN')}</p>
                        <Badge className={`text-xs ${p.status === 'completed' ? 'bg-green-500/10 text-green-500' : 'bg-amber-500/10 text-amber-500'}`}>{p.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
