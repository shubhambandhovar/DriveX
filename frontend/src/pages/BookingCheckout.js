import { useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Check, Clock, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import api from '@/lib/api';
import { toast } from 'sonner';
import { format } from 'date-fns';

export default function BookingCheckout() {
  const { vehicleId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state;
  const [loading, setLoading] = useState(false);
  const [booked, setBooked] = useState(null);

  if (!state?.vehicle) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground">No booking data. Please select a vehicle first.</p>
        <Button variant="outline" className="mt-4 rounded-full" onClick={() => navigate('/search')}>Browse Vehicles</Button>
      </div>
    );
  }

  const { vehicle, startDate, endDate, bookingType, days, total, deposit, depositRequired, bookingAmount } = state;
  const effectiveDeposit = depositRequired !== false ? (deposit || 0) : 0;
  const effectiveBookingAmount = bookingAmount || 0;
  const grandTotal = total + effectiveDeposit + effectiveBookingAmount;

  const handlePayment = async () => {
    setLoading(true);
    try {
      const bookingRes = await api.post('/bookings', {
        vehicle_id: vehicleId,
        start_date: startDate,
        end_date: endDate,
        booking_type: bookingType,
      });
      const booking = bookingRes.data;

      await api.post('/payments/initiate', {
        booking_id: booking.id,
        amount: grandTotal,
        type: 'booking',
      });

      setBooked(booking);
      toast.success('Booking confirmed!');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Booking failed');
    } finally {
      setLoading(false);
    }
  };

  if (booked) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center" data-testid="booking-success">
        <div className="w-20 h-20 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-6">
          <Check className="w-10 h-10 text-green-500" />
        </div>
        <h1 className="font-heading text-3xl font-bold">Booking Confirmed!</h1>
        <p className="text-muted-foreground mt-3">Your booking for {vehicle.title} has been confirmed.</p>
        <div className="glass-card rounded-xl p-6 mt-8 text-left space-y-3 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Booking ID</span><span className="font-mono text-xs">{booked.id.slice(0, 8)}...</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Vehicle</span><span>{vehicle.title}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Dates</span><span>{format(new Date(startDate), 'MMM dd')} - {format(new Date(endDate), 'MMM dd, yyyy')}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Type</span><span className="capitalize">{bookingType.replace('_', ' ')}</span></div>
          <Separator />
          <div className="flex justify-between font-semibold"><span>Total Paid</span><span className="text-primary">{'\u20B9'}{grandTotal.toLocaleString('en-IN')}</span></div>
        </div>
        <div className="flex gap-4 mt-8 justify-center">
          <Button variant="outline" className="rounded-full" onClick={() => navigate('/dashboard')} data-testid="go-to-dashboard-btn">View My Bookings</Button>
          <Button className="rounded-full bg-primary hover:bg-primary/90" onClick={() => navigate('/search')}>Book Another</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-8" data-testid="booking-checkout-page">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6 text-muted-foreground" data-testid="back-btn">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back
      </Button>

      <h1 className="font-heading text-3xl font-bold mb-8">Confirm Booking</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Vehicle Summary */}
        <div className="space-y-6">
          <div className="glass-card rounded-2xl overflow-hidden">
            <img src={vehicle.images?.[0]} alt={vehicle.title} className="w-full aspect-[16/10] object-cover" />
            <div className="p-5">
              <h2 className="font-heading text-xl font-semibold">{vehicle.title}</h2>
              <p className="text-sm text-muted-foreground mt-1">{vehicle.location}</p>
              <div className="flex gap-2 mt-3">
                <Badge variant="secondary" className="capitalize">{vehicle.type}</Badge>
                <Badge variant="secondary" className="capitalize">{vehicle.fuel_type}</Badge>
                <Badge variant="secondary" className="capitalize">{vehicle.transmission}</Badge>
              </div>
            </div>
          </div>

          {/* Policies */}
          <div className="glass-card rounded-xl p-5 space-y-3">
            <h3 className="font-heading font-semibold">Cancellation Policy</h3>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p className="flex items-start gap-2"><Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" /> Free cancellation up to 48 hours before pickup</p>
              <p className="flex items-start gap-2"><Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" /> 50% refund if cancelled 24-48 hours before</p>
              <p className="flex items-start gap-2"><Shield className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" /> No refund within 24 hours of pickup</p>
            </div>
          </div>
        </div>

        {/* Payment Summary */}
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h3 className="font-heading text-lg font-semibold">Booking Details</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Start Date</span><span>{format(new Date(startDate), 'EEE, MMM dd, yyyy')}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">End Date</span><span>{format(new Date(endDate), 'EEE, MMM dd, yyyy')}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Duration</span><span>{days} day{days > 1 ? 's' : ''}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Booking Type</span><span className="capitalize">{bookingType.replace('_', ' ')}</span></div>
            </div>

            <Separator />

            <h3 className="font-heading text-lg font-semibold">Price Breakdown</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{'\u20B9'}{vehicle.price_per_day?.toLocaleString('en-IN')} x {days} days</span>
                <span>{'\u20B9'}{total.toLocaleString('en-IN')}</span>
              </div>
              {depositRequired !== false ? (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Security Deposit (refundable)</span>
                  <span>{'\u20B9'}{effectiveDeposit.toLocaleString('en-IN')}</span>
                </div>
              ) : (
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Security Deposit</span>
                  <span className="text-xs text-green-500 font-medium">Not Required</span>
                </div>
              )}
              {effectiveBookingAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Booking Amount (advance)</span>
                  <span>{'\u20B9'}{effectiveBookingAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Platform Fee (8%)</span>
                <span>{'\u20B9'}{(total * 0.08).toLocaleString('en-IN')}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-bold">
                <span>Total Payable</span>
                <span className="text-primary">{'\u20B9'}{grandTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          <Button
            onClick={handlePayment}
            disabled={loading}
            className="w-full h-14 rounded-full bg-primary hover:bg-primary/90 font-semibold text-lg glow-primary"
            data-testid="confirm-payment-btn"
          >
            <CreditCard className="w-5 h-5 mr-2" />
            {loading ? 'Processing...' : `Pay ${'\u20B9'}${(total + deposit).toLocaleString('en-IN')}`}
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            Payment is MOCK for demo purposes. No real charges will be made.
          </p>
        </div>
      </div>
    </div>
  );
}
