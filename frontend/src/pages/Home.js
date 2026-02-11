import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, MapPin, Calendar, Car, Bike, Zap, Shield, Clock, ArrowRight, ChevronRight, Star, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import VehicleCard from '@/components/VehicleCard';
import api from '@/lib/api';

const categories = [
  { name: 'Cars', desc: 'Sedans, SUVs & Hatchbacks', icon: Car, type: 'car' },
  { name: 'Bikes', desc: 'Cruisers & Sports Bikes', icon: Bike, type: 'bike' },
  { name: 'Electric', desc: 'EVs & Hybrids', icon: Zap, fuel: 'electric' },
  { name: 'Premium', desc: 'Luxury & Performance', icon: Star, premium: true },
];

const steps = [
  { icon: Search, title: 'Search & Compare', desc: 'Browse hundreds of vehicles in your city. Filter by type, price, and features.' },
  { icon: Shield, title: 'Book Securely', desc: 'Verified owners, insured vehicles. Pay securely with our protected payment system.' },
  { icon: Car, title: 'Drive Away', desc: 'Pick up your vehicle and hit the road. Self-drive or with a driver - your choice.' },
];

export default function Home() {
  const navigate = useNavigate();
  const [city, setCity] = useState('Bangalore');
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        let res = await api.get('/vehicles?limit=6');
        if (res.data.vehicles.length === 0) {
          await api.post('/seed');
          res = await api.get('/vehicles?limit=6');
        }
        setFeatured(res.data.vehicles);
      } catch (err) {
        console.error('Failed to load vehicles:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    navigate(`/search?${params.toString()}`);
  };

  return (
    <div className="min-h-screen" data-testid="home-page">
      {/* Hero */}
      <section className="relative min-h-[92vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1615049977061-3297aa104b1e?crop=entropy&cs=srgb&fm=jpg&q=85&w=1920"
            alt="Night drive"
            className="w-full h-full object-cover"
          />
          <div className="hero-gradient absolute inset-0" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-4 md:px-8 text-center">
          <div className="animate-slide-up">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm mb-8">
              <Zap className="w-4 h-4" /> India's Fastest Growing Vehicle Rental Platform
            </div>
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-7xl font-bold text-foreground leading-[1.1]">
              Drive Your Way.
              <br />
              <span className="text-gradient-violet">Own the Road.</span>
            </h1>
            <p className="mt-6 text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
              Rent cars & bikes from trusted owners near you. Self-drive or with a driver.
              Verified vehicles, insured trips, seamless experience.
            </p>
          </div>

          {/* Search */}
          <div className="mt-12 max-w-3xl mx-auto glass-heavy rounded-2xl p-4 md:p-6" data-testid="hero-search">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex-1 relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pl-10 h-12 bg-secondary/50 border-transparent focus:border-primary"
                  placeholder="Enter city..."
                  value={city}
                  onChange={e => setCity(e.target.value)}
                  data-testid="search-city-input"
                />
              </div>
              <Button
                onClick={handleSearch}
                className="h-12 rounded-full px-8 bg-primary hover:bg-primary/90 font-semibold glow-primary"
                data-testid="search-button"
              >
                <Search className="w-5 h-5 mr-2" />
                Search Vehicles
              </Button>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-14 flex flex-wrap items-center justify-center gap-10 md:gap-16">
            {[
              { value: '500+', label: 'Vehicles' },
              { value: '10K+', label: 'Trips Completed' },
              { value: '15+', label: 'Cities' },
              { value: '4.8', label: 'Avg Rating', icon: Star },
            ].map(s => (
              <div key={s.label} className="text-center">
                <div className="flex items-center justify-center gap-1">
                  <span className="text-2xl md:text-3xl font-bold font-heading text-foreground">{s.value}</span>
                  {s.icon && <s.icon className="w-5 h-5 fill-amber-500 text-amber-500" />}
                </div>
                <span className="text-xs text-muted-foreground mt-1 block">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-24" data-testid="categories-section">
        <h2 className="font-heading text-3xl font-bold">Browse by Category</h2>
        <p className="mt-2 text-muted-foreground">Find the perfect ride for every occasion</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mt-10 animate-stagger">
          {categories.map(cat => (
            <Link
              key={cat.name}
              to={`/search?${cat.type ? `type=${cat.type}` : cat.fuel ? `fuel_type=${cat.fuel}` : 'min_price=3000'}`}
              className="group p-6 md:p-8 rounded-2xl glass-card hover:bg-white/10 hover:border-primary/30 transition-all duration-300"
              data-testid={`category-${cat.name.toLowerCase()}`}
            >
              <cat.icon className="w-10 h-10 text-primary mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="font-heading font-semibold text-lg">{cat.name}</h3>
              <p className="text-sm text-muted-foreground mt-1">{cat.desc}</p>
              <ChevronRight className="w-5 h-5 text-muted-foreground mt-3 group-hover:text-primary group-hover:translate-x-1 transition-all" />
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Vehicles */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-24" data-testid="featured-section">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h2 className="font-heading text-3xl font-bold">Featured Vehicles</h2>
            <p className="mt-2 text-muted-foreground">Handpicked rides from top-rated owners</p>
          </div>
          <Button variant="outline" onClick={() => navigate('/search')} className="rounded-full hidden md:flex" data-testid="view-all-btn">
            View All <ArrowRight className="ml-2 w-4 h-4" />
          </Button>
        </div>
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1,2,3].map(i => (
              <div key={i} className="rounded-2xl border border-white/10 bg-card animate-pulse">
                <div className="aspect-[16/10] bg-muted" />
                <div className="p-5 space-y-3">
                  <div className="h-5 bg-muted rounded w-3/4" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                  <div className="h-6 bg-muted rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 animate-stagger">
            {featured.map(v => <VehicleCard key={v.id} vehicle={v} />)}
          </div>
        )}
        <div className="md:hidden mt-8 text-center">
          <Button variant="outline" onClick={() => navigate('/search')} className="rounded-full">
            View All Vehicles <ArrowRight className="ml-2 w-4 h-4" />
          </Button>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-24" data-testid="how-it-works">
        <h2 className="font-heading text-3xl font-bold text-center">How DriveX Works</h2>
        <p className="mt-2 text-muted-foreground text-center">Get on the road in 3 simple steps</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 mt-16">
          {steps.map((step, i) => (
            <div key={i} className="text-center group">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-6 group-hover:bg-primary/20 transition-colors">
                <step.icon className="w-7 h-7 text-primary" />
              </div>
              <div className="text-xs font-semibold text-primary mb-2">STEP {i + 1}</div>
              <h3 className="font-heading font-semibold text-xl">{step.title}</h3>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-24" data-testid="cta-section">
        <div className="relative rounded-3xl overflow-hidden">
          <div className="absolute inset-0">
            <img
              src="https://images.unsplash.com/photo-1533558701576-23c65e0272fb?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200"
              alt="Car handover"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-background/70" />
          </div>
          <div className="relative p-10 md:p-20">
            <h2 className="font-heading text-3xl md:text-4xl font-bold max-w-lg">
              List Your Vehicle,<br />Earn Passive Income
            </h2>
            <p className="mt-4 text-muted-foreground max-w-md">
              Turn your idle vehicle into a money-making machine. Join 500+ owners earning on DriveX.
              Average monthly earning: {'\u20B9'}15,000 - {'\u20B9'}45,000.
            </p>
            <div className="flex gap-4 mt-8">
              <Button
                onClick={() => navigate('/signup?role=owner')}
                className="rounded-full px-8 py-6 bg-primary hover:bg-primary/90 font-semibold glow-primary"
                data-testid="become-owner-btn"
              >
                Become an Owner <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
