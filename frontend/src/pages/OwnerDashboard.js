import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Car, Plus, IndianRupee, CalendarDays, TrendingUp, Check, X, Clock, CheckCircle, XCircle, Trash2 } from 'lucide-react';
import api from '@/lib/api';
import { toast } from 'sonner';
import { format } from 'date-fns';

const statusColors = {
  pending: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  confirmed: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  active: 'bg-green-500/10 text-green-500 border-green-500/20',
  completed: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  cancelled: 'bg-red-500/10 text-red-500 border-red-500/20',
  approved: 'bg-green-500/10 text-green-500 border-green-500/20',
  rejected: 'bg-red-500/10 text-red-500 border-red-500/20',
};

const emptyVehicle = {
  title: '', description: '', type: 'car', brand: '', model: '', year: 2024,
  fuel_type: 'petrol', transmission: 'manual', seats: 5,
  price_per_day: '', deposit_amount: '', deposit_required: true, booking_amount: '',
  location: '', city: 'Bangalore',
  images: [''], features: [''],
};

export default function OwnerDashboard() {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [vehicleForm, setVehicleForm] = useState({ ...emptyVehicle });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/owner/vehicles').then(r => setVehicles(r.data)),
      api.get('/owner/bookings').then(r => setBookings(r.data)),
      api.get('/owner/earnings').then(r => setEarnings(r.data)),
    ]).finally(() => setLoading(false));
  }, []);

  const handleAddVehicle = async () => {
    if (!vehicleForm.title || !vehicleForm.brand || !vehicleForm.price_per_day) {
      toast.error('Fill in required fields'); return;
    }
    setSubmitting(true);
    try {
      const data = {
        ...vehicleForm,
        year: parseInt(vehicleForm.year),
        seats: parseInt(vehicleForm.seats),
        price_per_day: parseFloat(vehicleForm.price_per_day),
        deposit_amount: parseFloat(vehicleForm.deposit_amount) || 0,
        deposit_required: vehicleForm.deposit_required,
        booking_amount: parseFloat(vehicleForm.booking_amount) || 0,
        images: vehicleForm.images.filter(Boolean),
        features: vehicleForm.features.filter(Boolean),
      };
      await api.post('/vehicles', data);
      toast.success('Vehicle added! Pending admin approval.');
      setVehicleForm({ ...emptyVehicle });
      const res = await api.get('/owner/vehicles');
      setVehicles(res.data);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add vehicle');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookingAction = async (id, status) => {
    try {
      await api.put(`/bookings/${id}/status`, { status });
      toast.success(`Booking ${status}`);
      const res = await api.get('/owner/bookings');
      setBookings(res.data);
    } catch (err) {
      toast.error('Action failed');
    }
  };

  const handleDeleteVehicle = async (id) => {
    try {
      await api.delete(`/vehicles/${id}`);
      toast.success('Vehicle deleted');
      setVehicles(v => v.filter(x => x.id !== id));
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  const updateForm = (key, value) => setVehicleForm(prev => ({ ...prev, [key]: value }));
  const updateImage = (idx, val) => {
    const imgs = [...vehicleForm.images];
    imgs[idx] = val;
    setVehicleForm(prev => ({ ...prev, images: imgs }));
  };
  const updateFeature = (idx, val) => {
    const feats = [...vehicleForm.features];
    feats[idx] = val;
    setVehicleForm(prev => ({ ...prev, features: feats }));
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-8" data-testid="owner-dashboard">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-bold">Owner Dashboard</h1>
          <p className="text-muted-foreground mt-1">Manage your vehicles and bookings</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Vehicles', value: earnings?.total_vehicles || vehicles.length, icon: Car },
          { label: 'Total Earnings', value: `\u20B9${(earnings?.total_earnings || 0).toLocaleString('en-IN')}`, icon: IndianRupee },
          { label: 'Active Bookings', value: earnings?.active_bookings || 0, icon: CalendarDays },
          { label: 'Total Trips', value: earnings?.total_trips || 0, icon: TrendingUp },
        ].map(stat => (
          <div key={stat.label} className="glass-card rounded-xl p-5" data-testid={`stat-${stat.label.toLowerCase().replace(/\s/g, '-')}`}>
            <stat.icon className="w-5 h-5 text-primary mb-2" />
            <p className="text-2xl font-bold font-heading">{stat.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="vehicles" className="space-y-6">
        <TabsList className="bg-card border border-border" data-testid="owner-tabs">
          <TabsTrigger value="vehicles" data-testid="tab-vehicles"><Car className="w-4 h-4 mr-2" />My Vehicles</TabsTrigger>
          <TabsTrigger value="add" data-testid="tab-add"><Plus className="w-4 h-4 mr-2" />Add Vehicle</TabsTrigger>
          <TabsTrigger value="bookings" data-testid="tab-bookings"><CalendarDays className="w-4 h-4 mr-2" />Bookings</TabsTrigger>
          <TabsTrigger value="earnings" data-testid="tab-earnings"><TrendingUp className="w-4 h-4 mr-2" />Earnings</TabsTrigger>
        </TabsList>

        {/* My Vehicles */}
        <TabsContent value="vehicles" data-testid="vehicles-content">
          {vehicles.length === 0 ? (
            <div className="text-center py-16">
              <Car className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-heading text-xl font-semibold">No vehicles listed</h3>
              <p className="text-muted-foreground mt-2">Add your first vehicle to start earning</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {vehicles.map(v => (
                <div key={v.id} className="glass-card rounded-xl overflow-hidden" data-testid={`owner-vehicle-${v.id}`}>
                  <img src={v.images?.[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400'} alt={v.title} className="w-full h-40 object-cover" />
                  <div className="p-4">
                    <div className="flex items-start justify-between">
                      <h3 className="font-heading font-semibold">{v.title}</h3>
                      <Badge className={`${statusColors[v.approval_status]} capitalize text-xs`}>{v.approval_status}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {v.city} - {'\u20B9'}{v.price_per_day}/day
                      {v.booking_amount > 0 && <span className="ml-2 text-primary">| Booking: {'\u20B9'}{v.booking_amount}</span>}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {v.deposit_required === false ? (
                        <Badge variant="outline" className="text-green-500 border-green-500/30 text-xs">No Deposit</Badge>
                      ) : (
                        <Badge variant="outline" className="text-amber-500 border-amber-500/30 text-xs">Deposit: {'\u20B9'}{v.deposit_amount}</Badge>
                      )}
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Button variant="outline" size="sm" className="rounded-full text-destructive" onClick={() => handleDeleteVehicle(v.id)} data-testid={`delete-vehicle-${v.id}`}>
                        <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Add Vehicle */}
        <TabsContent value="add" data-testid="add-vehicle-content">
          <div className="glass-card rounded-2xl p-6 max-w-2xl space-y-5">
            <h3 className="font-heading text-xl font-semibold">Add New Vehicle</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><Label className="text-sm">Title *</Label><Input className="mt-1.5 h-11 bg-secondary/50 border-transparent" placeholder="e.g. Hyundai Creta SX" value={vehicleForm.title} onChange={e => updateForm('title', e.target.value)} data-testid="vehicle-title-input" /></div>
              <div><Label className="text-sm">Brand *</Label><Input className="mt-1.5 h-11 bg-secondary/50 border-transparent" placeholder="e.g. Hyundai" value={vehicleForm.brand} onChange={e => updateForm('brand', e.target.value)} data-testid="vehicle-brand-input" /></div>
              <div><Label className="text-sm">Model</Label><Input className="mt-1.5 h-11 bg-secondary/50 border-transparent" placeholder="e.g. Creta SX" value={vehicleForm.model} onChange={e => updateForm('model', e.target.value)} data-testid="vehicle-model-input" /></div>
              <div><Label className="text-sm">Year</Label><Input type="number" className="mt-1.5 h-11 bg-secondary/50 border-transparent" value={vehicleForm.year} onChange={e => updateForm('year', e.target.value)} data-testid="vehicle-year-input" /></div>
              <div>
                <Label className="text-sm">Type</Label>
                <Select value={vehicleForm.type} onValueChange={v => updateForm('type', v)}>
                  <SelectTrigger className="mt-1.5 h-11 bg-secondary/50 border-transparent" data-testid="vehicle-type-select"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="car">Car</SelectItem><SelectItem value="bike">Bike</SelectItem></SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm">Fuel Type</Label>
                <Select value={vehicleForm.fuel_type} onValueChange={v => updateForm('fuel_type', v)}>
                  <SelectTrigger className="mt-1.5 h-11 bg-secondary/50 border-transparent" data-testid="vehicle-fuel-select"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="petrol">Petrol</SelectItem><SelectItem value="diesel">Diesel</SelectItem><SelectItem value="electric">Electric</SelectItem></SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm">Transmission</Label>
                <Select value={vehicleForm.transmission} onValueChange={v => updateForm('transmission', v)}>
                  <SelectTrigger className="mt-1.5 h-11 bg-secondary/50 border-transparent" data-testid="vehicle-trans-select"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="manual">Manual</SelectItem><SelectItem value="automatic">Automatic</SelectItem></SelectContent>
                </Select>
              </div>
              <div><Label className="text-sm">Seats</Label><Input type="number" className="mt-1.5 h-11 bg-secondary/50 border-transparent" value={vehicleForm.seats} onChange={e => updateForm('seats', e.target.value)} data-testid="vehicle-seats-input" /></div>
              <div><Label className="text-sm">Price per Day (₹) *</Label><Input type="number" className="mt-1.5 h-11 bg-secondary/50 border-transparent" placeholder="e.g. 2500" value={vehicleForm.price_per_day} onChange={e => updateForm('price_per_day', e.target.value)} data-testid="vehicle-price-input" /></div>
              <div><Label className="text-sm">Security Deposit (₹)</Label><Input type="number" className="mt-1.5 h-11 bg-secondary/50 border-transparent" placeholder="e.g. 5000" value={vehicleForm.deposit_amount} onChange={e => updateForm('deposit_amount', e.target.value)} data-testid="vehicle-deposit-input" /></div>
              <div><Label className="text-sm">Booking Amount (₹) - Advance to confirm</Label><Input type="number" className="mt-1.5 h-11 bg-secondary/50 border-transparent" placeholder="e.g. 500" value={vehicleForm.booking_amount} onChange={e => updateForm('booking_amount', e.target.value)} data-testid="vehicle-booking-amount-input" /></div>
              <div><Label className="text-sm">Location</Label><Input className="mt-1.5 h-11 bg-secondary/50 border-transparent" placeholder="e.g. Koramangala" value={vehicleForm.location} onChange={e => updateForm('location', e.target.value)} data-testid="vehicle-location-input" /></div>
              <div><Label className="text-sm">City</Label><Input className="mt-1.5 h-11 bg-secondary/50 border-transparent" value={vehicleForm.city} onChange={e => updateForm('city', e.target.value)} data-testid="vehicle-city-input" /></div>
            </div>
            {/* Deposit Required Toggle */}
            <div className="flex items-center justify-between p-4 bg-secondary/30 rounded-xl">
              <div>
                <Label className="text-sm font-medium">Security Deposit Required?</Label>
                <p className="text-xs text-muted-foreground mt-0.5">Toggle off to let users book without a security deposit</p>
              </div>
              <Switch checked={vehicleForm.deposit_required} onCheckedChange={v => updateForm('deposit_required', v)} data-testid="vehicle-deposit-required-switch" />
            </div>
            <div>
              <Label className="text-sm">Description</Label>
              <Textarea className="mt-1.5 bg-secondary/50 border-transparent min-h-[80px]" placeholder="Describe your vehicle..." value={vehicleForm.description} onChange={e => updateForm('description', e.target.value)} data-testid="vehicle-desc-input" />
            </div>
            <div>
              <Label className="text-sm">Image URLs (one per field)</Label>
              {vehicleForm.images.map((img, i) => (
                <Input key={i} className="mt-1.5 h-11 bg-secondary/50 border-transparent" placeholder="https://..." value={img} onChange={e => updateImage(i, e.target.value)} data-testid={`vehicle-image-${i}`} />
              ))}
              <Button variant="ghost" size="sm" className="mt-2 text-primary" onClick={() => setVehicleForm(p => ({ ...p, images: [...p.images, ''] }))}>+ Add Image URL</Button>
            </div>
            <div>
              <Label className="text-sm">Features (one per field)</Label>
              {vehicleForm.features.map((f, i) => (
                <Input key={i} className="mt-1.5 h-11 bg-secondary/50 border-transparent" placeholder="e.g. Sunroof" value={f} onChange={e => updateFeature(i, e.target.value)} data-testid={`vehicle-feature-${i}`} />
              ))}
              <Button variant="ghost" size="sm" className="mt-2 text-primary" onClick={() => setVehicleForm(p => ({ ...p, features: [...p.features, ''] }))}>+ Add Feature</Button>
            </div>
            <Button onClick={handleAddVehicle} disabled={submitting} className="rounded-full bg-primary hover:bg-primary/90 px-8" data-testid="submit-vehicle-btn">
              {submitting ? 'Adding...' : 'Add Vehicle'}
            </Button>
          </div>
        </TabsContent>

        {/* Bookings */}
        <TabsContent value="bookings" data-testid="owner-bookings-content">
          {bookings.length === 0 ? (
            <div className="text-center py-16">
              <CalendarDays className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-heading text-xl font-semibold">No bookings yet</h3>
              <p className="text-muted-foreground mt-2">Bookings for your vehicles will appear here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map(b => (
                <div key={b.id} className="glass-card rounded-xl p-5" data-testid={`owner-booking-${b.id}`}>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-heading font-semibold">{b.vehicle_title}</h3>
                      <p className="text-sm text-muted-foreground">{format(new Date(b.start_date), 'MMM dd')} - {format(new Date(b.end_date), 'MMM dd, yyyy')}</p>
                    </div>
                    <Badge className={`${statusColors[b.status]} capitalize`}>{b.status}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-sm">
                      <span className="text-muted-foreground">Payout: </span>
                      <span className="font-semibold text-primary">{'\u20B9'}{b.owner_payout?.toLocaleString('en-IN')}</span>
                    </div>
                    {b.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button size="sm" className="rounded-full bg-green-600 hover:bg-green-700" onClick={() => handleBookingAction(b.id, 'confirmed')} data-testid={`confirm-booking-${b.id}`}>
                          <Check className="w-4 h-4 mr-1" /> Confirm
                        </Button>
                        <Button size="sm" variant="outline" className="rounded-full text-destructive" onClick={() => handleBookingAction(b.id, 'cancelled')} data-testid={`reject-booking-${b.id}`}>
                          <X className="w-4 h-4 mr-1" /> Reject
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Earnings */}
        <TabsContent value="earnings" data-testid="earnings-content">
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-8 text-center">
              <p className="text-sm text-muted-foreground">Total Earnings</p>
              <p className="text-4xl font-bold font-heading text-primary mt-2" data-testid="total-earnings">
                {'\u20B9'}{(earnings?.total_earnings || 0).toLocaleString('en-IN')}
              </p>
              <p className="text-sm text-muted-foreground mt-2">From {earnings?.total_trips || 0} completed trips</p>
            </div>
            <div className="glass-card rounded-2xl p-6">
              <h3 className="font-heading font-semibold mb-4">Recent Payouts</h3>
              {earnings?.recent_bookings?.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No completed trips yet</p>
              ) : (
                <div className="space-y-3">
                  {earnings?.recent_bookings?.map(b => (
                    <div key={b.id} className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                      <div>
                        <p className="text-sm font-medium">{b.vehicle_title}</p>
                        <p className="text-xs text-muted-foreground">{b.days} days</p>
                      </div>
                      <span className="font-semibold text-green-500">+{'\u20B9'}{b.owner_payout?.toLocaleString('en-IN')}</span>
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
