import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Star, MapPin, Fuel, Settings2, Users } from 'lucide-react';

export default function VehicleCard({ vehicle }) {
  return (
    <Link
      to={`/vehicles/${vehicle.id}`}
      className="group relative overflow-hidden rounded-2xl border border-white/10 bg-card card-hover block"
      data-testid={`vehicle-card-${vehicle.id}`}
    >
      <div className="aspect-[16/10] overflow-hidden relative">
        <img
          src={vehicle.images?.[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800'}
          alt={vehicle.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <Badge
          className="absolute top-3 right-3 capitalize bg-background/80 backdrop-blur-sm text-foreground border-0"
          data-testid={`vehicle-type-badge-${vehicle.id}`}
        >
          {vehicle.type}
        </Badge>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-heading font-semibold text-lg truncate">{vehicle.title}</h3>
            <div className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{vehicle.location || vehicle.city}</span>
            </div>
          </div>
          {vehicle.rating > 0 && (
            <div className="flex items-center gap-1 shrink-0">
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
              <span className="text-sm font-medium">{vehicle.rating}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1 capitalize"><Fuel className="w-3.5 h-3.5" /> {vehicle.fuel_type}</span>
          <span className="flex items-center gap-1 capitalize"><Settings2 className="w-3.5 h-3.5" /> {vehicle.transmission}</span>
          <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {vehicle.seats} seats</span>
        </div>

        <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/10">
          <div>
            <span className="text-xl font-bold font-heading text-primary">
              {'\u20B9'}{vehicle.price_per_day?.toLocaleString('en-IN')}
            </span>
            <span className="text-sm text-muted-foreground">/day</span>
          </div>
          <div className="flex items-center gap-2">
            {vehicle.deposit_required === false && (
              <Badge variant="outline" className="text-green-500 border-green-500/30 text-[10px] px-1.5 py-0">No Deposit</Badge>
            )}
            {vehicle.booking_amount > 0 && (
              <span className="text-[10px] text-muted-foreground">Book @ {'\u20B9'}{vehicle.booking_amount}</span>
            )}
            {vehicle.total_trips > 0 && !vehicle.booking_amount && (
              <span className="text-xs text-muted-foreground">{vehicle.total_trips} trips</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
