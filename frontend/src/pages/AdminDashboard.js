import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart3, Users, Car, CalendarDays, FileCheck, IndianRupee, Shield, Check, X, Search, AlertCircle, Clock } from 'lucide-react';
import api from '@/lib/api';
import { toast } from 'sonner';
import { format } from 'date-fns';

const statusColors = {
  pending: 'bg-amber-500/10 text-amber-500',
  approved: 'bg-green-500/10 text-green-500',
  rejected: 'bg-red-500/10 text-red-500',
  confirmed: 'bg-blue-500/10 text-blue-500',
  active: 'bg-green-500/10 text-green-500',
  completed: 'bg-emerald-500/10 text-emerald-500',
  cancelled: 'bg-red-500/10 text-red-500',
  under_review: 'bg-blue-500/10 text-blue-500',
};

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [kycReviews, setKycReviews] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/admin/stats').then(r => setStats(r.data)),
      api.get('/admin/users').then(r => setUsers(r.data)),
      api.get('/admin/kyc-reviews?status=pending').then(r => setKycReviews(r.data)),
      api.get('/admin/vehicles').then(r => setVehicles(r.data)),
      api.get('/admin/bookings').then(r => setBookings(r.data)),
    ]).finally(() => setLoading(false));
  }, []);

  const handleKYCReview = async (kycId, status) => {
    try {
      await api.put(`/admin/kyc/${kycId}/review`, { status, notes: `${status} by admin` });
      toast.success(`KYC ${status}`);
      const res = await api.get('/admin/kyc-reviews?status=pending');
      setKycReviews(res.data);
      const statsRes = await api.get('/admin/stats');
      setStats(statsRes.data);
    } catch (err) {
      toast.error('Action failed');
    }
  };

  const handleVehicleApproval = async (vehicleId, status) => {
    try {
      await api.put(`/admin/vehicles/${vehicleId}/approve`, { status });
      toast.success(`Vehicle ${status}`);
      const res = await api.get('/admin/vehicles');
      setVehicles(res.data);
      const statsRes = await api.get('/admin/stats');
      setStats(statsRes.data);
    } catch (err) {
      toast.error('Action failed');
    }
  };

  const filteredUsers = users.filter(u =>
    u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/4" />
          <div className="grid grid-cols-4 gap-4">{[1,2,3,4].map(i => <div key={i} className="h-24 bg-muted rounded-xl" />)}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8" data-testid="admin-dashboard">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-1">Platform overview and management</p>
        </div>
        <Badge className="bg-primary/10 text-primary border-primary/20">
          <Shield className="w-3.5 h-3.5 mr-1" /> {user?.role}
        </Badge>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-8">
        {[
          { label: 'Users', value: stats?.total_users || 0, icon: Users },
          { label: 'Owners', value: stats?.total_owners || 0, icon: Users },
          { label: 'Vehicles', value: stats?.total_vehicles || 0, icon: Car },
          { label: 'Bookings', value: stats?.total_bookings || 0, icon: CalendarDays },
          { label: 'Pending KYC', value: stats?.pending_kyc || 0, icon: FileCheck, alert: true },
          { label: 'Pending Vehicles', value: stats?.pending_vehicles || 0, icon: AlertCircle, alert: true },
          { label: 'Revenue', value: `\u20B9${(stats?.total_revenue || 0).toLocaleString('en-IN')}`, icon: IndianRupee },
        ].map(s => (
          <div key={s.label} className={`glass-card rounded-xl p-4 ${s.alert && s.value > 0 ? 'border-amber-500/30' : ''}`} data-testid={`admin-stat-${s.label.toLowerCase().replace(/\s/g, '-')}`}>
            <s.icon className={`w-5 h-5 mb-2 ${s.alert && s.value > 0 ? 'text-amber-500' : 'text-primary'}`} />
            <p className="text-xl font-bold font-heading">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-card border border-border flex-wrap" data-testid="admin-tabs">
          <TabsTrigger value="overview"><BarChart3 className="w-4 h-4 mr-2" />Overview</TabsTrigger>
          <TabsTrigger value="users"><Users className="w-4 h-4 mr-2" />Users</TabsTrigger>
          <TabsTrigger value="kyc"><FileCheck className="w-4 h-4 mr-2" />KYC Review{kycReviews.length > 0 && <Badge className="ml-2 bg-amber-500 text-white h-5 min-w-5 flex items-center justify-center text-xs">{kycReviews.length}</Badge>}</TabsTrigger>
          <TabsTrigger value="vehicles"><Car className="w-4 h-4 mr-2" />Vehicles</TabsTrigger>
          <TabsTrigger value="bookings"><CalendarDays className="w-4 h-4 mr-2" />Bookings</TabsTrigger>
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview" data-testid="overview-content">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-card rounded-2xl p-6">
              <h3 className="font-heading font-semibold mb-4">Recent Bookings</h3>
              <div className="space-y-3">
                {bookings.slice(0, 5).map(b => (
                  <div key={b.id} className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                    <div>
                      <p className="text-sm font-medium">{b.vehicle_title}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(b.created_at), 'MMM dd, yyyy')}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{'\u20B9'}{b.total_amount?.toLocaleString('en-IN')}</p>
                      <Badge className={`${statusColors[b.status]} capitalize text-xs`}>{b.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="glass-card rounded-2xl p-6">
              <h3 className="font-heading font-semibold mb-4">Pending Actions</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl">
                  <div className="flex items-center gap-3">
                    <FileCheck className="w-5 h-5 text-amber-500" />
                    <div>
                      <p className="text-sm font-medium">KYC Reviews Pending</p>
                      <p className="text-xs text-muted-foreground">Documents awaiting verification</p>
                    </div>
                  </div>
                  <span className="text-2xl font-bold font-heading text-amber-500">{stats?.pending_kyc || 0}</span>
                </div>
                <div className="flex items-center justify-between p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl">
                  <div className="flex items-center gap-3">
                    <Car className="w-5 h-5 text-amber-500" />
                    <div>
                      <p className="text-sm font-medium">Vehicle Approvals Pending</p>
                      <p className="text-xs text-muted-foreground">New listings awaiting review</p>
                    </div>
                  </div>
                  <span className="text-2xl font-bold font-heading text-amber-500">{stats?.pending_vehicles || 0}</span>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Users */}
        <TabsContent value="users" data-testid="users-content">
          <div className="space-y-4">
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input className="pl-10 h-10 bg-secondary/50 border-transparent rounded-full" placeholder="Search users..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} data-testid="search-users-input" />
            </div>
            <div className="glass-card rounded-xl overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>KYC</TableHead>
                    <TableHead>Joined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map(u => (
                    <TableRow key={u.id} data-testid={`user-row-${u.id}`}>
                      <TableCell className="font-medium">{u.name}</TableCell>
                      <TableCell className="text-muted-foreground">{u.email}</TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{u.role}</Badge></TableCell>
                      <TableCell className="capitalize text-sm">{u.user_type}</TableCell>
                      <TableCell><Badge className={`${statusColors[u.kyc_status]} capitalize text-xs`}>{u.kyc_status}</Badge></TableCell>
                      <TableCell className="text-sm text-muted-foreground">{u.created_at ? format(new Date(u.created_at), 'MMM dd, yy') : '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        {/* KYC Review */}
        <TabsContent value="kyc" data-testid="kyc-review-content">
          {kycReviews.length === 0 ? (
            <div className="text-center py-16">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h3 className="font-heading text-xl font-semibold">All caught up!</h3>
              <p className="text-muted-foreground mt-2">No pending KYC reviews</p>
            </div>
          ) : (
            <div className="space-y-4">
              {kycReviews.map(doc => (
                <div key={doc.id} className="glass-card rounded-xl p-5" data-testid={`kyc-review-${doc.id}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-3">
                        <FileCheck className="w-5 h-5 text-primary" />
                        <div>
                          <p className="font-semibold capitalize">{doc.document_type.replace('_', ' ')}</p>
                          <p className="text-sm text-muted-foreground">{doc.user?.name} ({doc.user?.email})</p>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">Submitted: {format(new Date(doc.created_at), 'MMM dd, yyyy HH:mm')}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" className="rounded-full bg-green-600 hover:bg-green-700" onClick={() => handleKYCReview(doc.id, 'approved')} data-testid={`approve-kyc-${doc.id}`}>
                        <Check className="w-4 h-4 mr-1" /> Approve
                      </Button>
                      <Button size="sm" variant="outline" className="rounded-full text-destructive" onClick={() => handleKYCReview(doc.id, 'rejected')} data-testid={`reject-kyc-${doc.id}`}>
                        <X className="w-4 h-4 mr-1" /> Reject
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Vehicles */}
        <TabsContent value="vehicles" data-testid="admin-vehicles-content">
          <div className="glass-card rounded-xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Price/Day</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicles.map(v => (
                  <TableRow key={v.id} data-testid={`admin-vehicle-${v.id}`}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {v.images?.[0] && <img src={v.images[0]} alt="" className="w-10 h-8 rounded object-cover" />}
                        <span className="font-medium">{v.title}</span>
                      </div>
                    </TableCell>
                    <TableCell className="capitalize">{v.type}</TableCell>
                    <TableCell>{v.city}</TableCell>
                    <TableCell>{'\u20B9'}{v.price_per_day?.toLocaleString('en-IN')}</TableCell>
                    <TableCell><Badge className={`${statusColors[v.approval_status]} capitalize text-xs`}>{v.approval_status}</Badge></TableCell>
                    <TableCell>
                      {v.approval_status === 'pending' && (
                        <div className="flex gap-2">
                          <Button size="sm" variant="ghost" className="text-green-500 h-8" onClick={() => handleVehicleApproval(v.id, 'approved')} data-testid={`approve-vehicle-${v.id}`}>
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button size="sm" variant="ghost" className="text-destructive h-8" onClick={() => handleVehicleApproval(v.id, 'rejected')} data-testid={`reject-vehicle-${v.id}`}>
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Bookings */}
        <TabsContent value="bookings" data-testid="admin-bookings-content">
          <div className="glass-card rounded-xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Commission</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bookings.map(b => (
                  <TableRow key={b.id} data-testid={`admin-booking-${b.id}`}>
                    <TableCell className="font-medium">{b.vehicle_title}</TableCell>
                    <TableCell className="text-sm">{format(new Date(b.start_date), 'MMM dd')} - {format(new Date(b.end_date), 'MMM dd')}</TableCell>
                    <TableCell>{'\u20B9'}{b.total_amount?.toLocaleString('en-IN')}</TableCell>
                    <TableCell className="text-primary">{'\u20B9'}{b.commission?.toLocaleString('en-IN')}</TableCell>
                    <TableCell><Badge className={`${statusColors[b.status]} capitalize text-xs`}>{b.status}</Badge></TableCell>
                    <TableCell className="text-sm text-muted-foreground">{format(new Date(b.created_at), 'MMM dd, yy')}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function CheckCircle(props) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
  );
}
