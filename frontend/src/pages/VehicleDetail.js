import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapPin, Fuel, Settings2, Users, Star, Shield, Calendar as CalendarIcon, Clock, ArrowLeft, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { format, differenceInDays } from 'date-fns';

export default function VehicleDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [bookingType, setBookingType] = useState('self_drive');

  useEffect(() => {
    api.get(`/vehicles/${id}`)
      .then(res => { setVehicle(res.data); setLoading(false); })
      .catch(() => { navigate('/search'); });
  }, [id, navigate]);

  if (loading || !vehicle) {
    return (
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-1/4" />
          <div className="aspect-[16/9] bg-muted rounded-2xl" />
          <div className="h-6 bg-muted rounded w-1/2" />
        </div>
      </div>
    );
  }

  const days = startDate && endDate ? Math.max(differenceInDays(endDate, startDate), 1) : 0;
  const total = days * vehicle.price_per_day;
  const depositRequired = vehicle.deposit_required !== false;
  const deposit = depositRequired ? (vehicle.deposit_amount || 0) : 0;
  const bookingAmount = vehicle.booking_amount || 0;

  const handleBook = () => {
    if (!user) { navigate('/login'); return; }
    if (!startDate || !endDate) return;
    navigate(`/booking/${vehicle.id}`, {
      state: {
        vehicle, startDate: startDate.toISOString(), endDate: endDate.toISOString(),
        bookingType, days, total, deposit, depositRequired, bookingAmount,
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8" data-testid="vehicle-detail-page">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6 text-muted-foreground" data-testid="back-btn">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Left - Images & Details */}
        <div className="lg:col-span-7 space-y-6">
          {/* Main Image */}
          <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-white/10">
            <img src={vehicle.images?.[selectedImage] || vehicle.images?.[0]} alt={vehicle.title} className="w-full h-full object-cover" />
          </div>
          {vehicle.images?.length > 1 && (
            <div className="flex gap-3">
              {vehicle.images.map((img, i) => (
                <button key={i} onClick={() => setSelectedImage(i)}
                  className={`w-20 h-14 rounded-lg overflow-hidden border-2 transition-all ${i === selectedImage ? 'border-primary' : 'border-transparent opacity-60 hover:opacity-100'}`}
                  data-testid={`image-thumb-${i}`}>
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Vehicle Info */}
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="font-heading text-3xl font-bold" data-testid="vehicle-title">{vehicle.title}</h1>
                <div className="flex items-center gap-3 mt-2 text-muted-foreground">
                  <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {vehicle.location}</span>
                  {vehicle.rating > 0 && <span className="flex items-center gap-1"><Star className="w-4 h-4 fill-amber-500 text-amber-500" /> {vehicle.rating}</span>}
                  <span className="text-xs">{vehicle.total_trips} trips</span>
                </div>
              </div>
              <Badge variant="outline" className="capitalize text-sm px-4 py-1">{vehicle.type}</Badge>
            </div>

            <p className="mt-4 text-muted-foreground leading-relaxed">{vehicle.description}</p>

            <Separator className="my-6" />

            {/* Specs */}
            <h3 className="font-heading font-semibold text-lg mb-4">Specifications</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { icon: Fuel, label: 'Fuel', value: vehicle.fuel_type },
                { icon: Settings2, label: 'Transmission', value: vehicle.transmission },
                { icon: Users, label: 'Seats', value: vehicle.seats },
                { icon: CalendarIcon, label: 'Year', value: vehicle.year },
              ].map(spec => (
                <div key={spec.label} className="glass-card rounded-xl p-4 text-center">
                  <spec.icon className="w-5 h-5 text-primary mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">{spec.label}</p>
                  <p className="font-semibold capitalize mt-1">{spec.value}</p>
                </div>
              ))}
            </div>

            <Separator className="my-6" />

            {/* Features */}
            <h3 className="font-heading font-semibold text-lg mb-4">Features</h3>
            <div className="flex flex-wrap gap-2">
              {vehicle.features?.map(f => (
                <Badge key={f} variant="secondary" className="px-3 py-1.5 text-sm">
                  <Check className="w-3.5 h-3.5 mr-1.5 text-green-500" />{f}
                </Badge>
              ))}
            </div>

            {/* Owner */}
            {vehicle.owner && (
              <>
                <Separator className="my-6" />
                <h3 className="font-heading font-semibold text-lg mb-4">Hosted by</h3>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center font-heading font-bold text-primary text-lg">
                    {vehicle.owner.name?.[0]}
                  </div>
                  <div>
                    <p className="font-semibold">{vehicle.owner.name}</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      {vehicle.owner.kyc_status === 'approved' && <Badge variant="outline" className="text-green-500 border-green-500/30 text-xs"><Shield className="w-3 h-3 mr-1" />Verified</Badge>}
                      <span className="capitalize">{vehicle.owner.user_type} owner</span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right - Booking */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 glass-card rounded-2xl p-6 space-y-6" data-testid="booking-panel">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-heading text-primary">{'\u20B9'}{vehicle.price_per_day?.toLocaleString('en-IN')}</span>
              <span className="text-muted-foreground">/day</span>
            </div>

            <Separator />

            {/* Date Pickers */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-2">Start Date</p>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left h-11" data-testid="start-date-picker">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {startDate ? format(startDate, 'MMM dd') : 'Pick date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={startDate} onSelect={setStartDate} disabled={(date) => date < new Date()} />
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">End Date</p>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left h-11" data-testid="end-date-picker">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {endDate ? format(endDate, 'MMM dd') : 'Pick date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={endDate} onSelect={setEndDate} disabled={(date) => date < (startDate || new Date())} />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* Booking Type */}
            <div>
              <p className="text-sm text-muted-foreground mb-2">Booking Type</p>
              <Select value={bookingType} onValueChange={setBookingType}>
                <SelectTrigger className="h-11" data-testid="booking-type-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="self_drive">Self Drive</SelectItem>
                  <SelectItem value="with_driver">With Driver</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Price Breakdown */}
            {days > 0 && (
              <div className="space-y-3 text-sm" data-testid="price-breakdown">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{'\u20B9'}{vehicle.price_per_day?.toLocaleString('en-IN')} x {days} days</span>
                  <span>{'\u20B9'}{total.toLocaleString('en-IN')}</span>
                </div>
                {depositRequired ? (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Security Deposit (refundable)</span>
                    <span>{'\u20B9'}{deposit.toLocaleString('en-IN')}</span>
                  </div>
                ) : (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Security Deposit</span>
                    <Badge variant="outline" className="text-green-500 border-green-500/30 text-xs">Not Required</Badge>
                  </div>
                )}
                {bookingAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Booking Amount (advance)</span>
                    <span>{'\u20B9'}{bookingAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between font-semibold text-base">
                  <span>Total Payable</span>
                  <span className="text-primary">{'\u20B9'}{(total + deposit + bookingAmount).toLocaleString('en-IN')}</span>
                </div>
              </div>
            )}

            <Button
              onClick={handleBook}
              disabled={!startDate || !endDate}
              className="w-full h-12 rounded-full bg-primary hover:bg-primary/90 font-semibold glow-primary"
              data-testid="book-now-btn"
            >
              {!user ? 'Login to Book' : !startDate || !endDate ? 'Select Dates' : 'Book Now'}
            </Button>

            <div className="flex items-center gap-2 text-xs text-muted-foreground justify-center">
              <Shield className="w-4 h-4" />
              <span>Free cancellation up to 48 hours before pickup</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
