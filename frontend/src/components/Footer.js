import { Link } from 'react-router-dom';
import { Car, Mail, Phone, MapPin } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

export default function Footer() {
  return (
    <footer className="border-t border-border bg-card/50" data-testid="footer">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
                <Car className="w-5 h-5 text-white" />
              </div>
              <span className="font-heading text-xl font-bold">DriveX</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              India's premium peer-to-peer vehicle rental marketplace. Rent cars & bikes from trusted owners near you.
            </p>
          </div>
          <div>
            <h4 className="font-heading font-semibold mb-4">Quick Links</h4>
            <div className="space-y-3">
              <Link to="/search" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">Browse Vehicles</Link>
              <Link to="/search?type=car" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">Rent a Car</Link>
              <Link to="/search?type=bike" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">Rent a Bike</Link>
              <Link to="/signup?role=owner" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">List Your Vehicle</Link>
            </div>
          </div>
          <div>
            <h4 className="font-heading font-semibold mb-4">Support</h4>
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Help Center</p>
              <p className="text-sm text-muted-foreground">Cancellation Policy</p>
              <p className="text-sm text-muted-foreground">Insurance Coverage</p>
              <p className="text-sm text-muted-foreground">Terms & Conditions</p>
            </div>
          </div>
          <div>
            <h4 className="font-heading font-semibold mb-4">Contact</h4>
            <div className="space-y-3">
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Mail className="w-4 h-4" /> support@drivex.in</p>
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Phone className="w-4 h-4" /> +91 80 1234 5678</p>
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><MapPin className="w-4 h-4" /> Bangalore, India</p>
            </div>
          </div>
        </div>
        <Separator className="my-8" />
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>2026 DriveX. All rights reserved.</p>
          <div className="flex gap-6">
            <span className="hover:text-foreground cursor-pointer transition-colors">Privacy Policy</span>
            <span className="hover:text-foreground cursor-pointer transition-colors">Terms of Service</span>
            <span className="hover:text-foreground cursor-pointer transition-colors">Cookie Policy</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
