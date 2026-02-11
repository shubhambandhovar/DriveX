import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import VehicleCard from '@/components/VehicleCard';
import api from '@/lib/api';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [vehicles, setVehicles] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    type: searchParams.get('type') || '',
    city: searchParams.get('city') || '',
    fuel_type: searchParams.get('fuel_type') || '',
    transmission: searchParams.get('transmission') || '',
    min_price: searchParams.get('min_price') || '',
    max_price: searchParams.get('max_price') || '',
  });

  const fetchVehicles = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', p);
      params.set('limit', '12');
      Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
      const res = await api.get(`/vehicles?${params.toString()}`);
      setVehicles(res.data.vehicles);
      setTotal(res.data.total);
      setPages(res.data.pages);
      setPage(p);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchVehicles(1); }, [fetchVehicles]);

  const updateFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({ search: '', type: '', city: '', fuel_type: '', transmission: '', min_price: '', max_price: '' });
    setSearchParams({});
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8" data-testid="search-page">
      {/* Search Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-heading text-3xl font-bold">Explore Vehicles</h1>
          <p className="text-muted-foreground mt-1">{total} vehicles available</p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              className="pl-10 h-11 bg-secondary/50 border-transparent focus:border-primary rounded-full"
              placeholder="Search vehicles..."
              value={filters.search}
              onChange={e => updateFilter('search', e.target.value)}
              data-testid="search-input"
            />
          </div>
          <Button variant="outline" className="h-11 rounded-full gap-2" onClick={() => setShowFilters(!showFilters)} data-testid="toggle-filters-btn">
            <SlidersHorizontal className="w-4 h-4" />
            Filters
            {activeFilterCount > 0 && <Badge className="ml-1 bg-primary text-white h-5 w-5 p-0 flex items-center justify-center text-xs">{activeFilterCount}</Badge>}
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      {showFilters && (
        <div className="glass-card rounded-2xl p-6 mb-8" data-testid="filter-panel">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-semibold">Filters</h3>
            {activeFilterCount > 0 && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground" data-testid="clear-filters-btn">
                <X className="w-4 h-4 mr-1" /> Clear all
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <Select value={filters.type} onValueChange={v => updateFilter('type', v === 'all' ? '' : v)}>
              <SelectTrigger className="h-11 bg-secondary/50 border-transparent" data-testid="filter-type">
                <SelectValue placeholder="Vehicle Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="car">Cars</SelectItem>
                <SelectItem value="bike">Bikes</SelectItem>
              </SelectContent>
            </Select>
            <Input placeholder="City" value={filters.city} onChange={e => updateFilter('city', e.target.value)} className="h-11 bg-secondary/50 border-transparent" data-testid="filter-city" />
            <Select value={filters.fuel_type} onValueChange={v => updateFilter('fuel_type', v === 'all' ? '' : v)}>
              <SelectTrigger className="h-11 bg-secondary/50 border-transparent" data-testid="filter-fuel">
                <SelectValue placeholder="Fuel Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Fuel</SelectItem>
                <SelectItem value="petrol">Petrol</SelectItem>
                <SelectItem value="diesel">Diesel</SelectItem>
                <SelectItem value="electric">Electric</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filters.transmission} onValueChange={v => updateFilter('transmission', v === 'all' ? '' : v)}>
              <SelectTrigger className="h-11 bg-secondary/50 border-transparent" data-testid="filter-transmission">
                <SelectValue placeholder="Transmission" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="manual">Manual</SelectItem>
                <SelectItem value="automatic">Automatic</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Input type="number" placeholder="Min ₹" value={filters.min_price} onChange={e => updateFilter('min_price', e.target.value)} className="h-11 bg-secondary/50 border-transparent" data-testid="filter-min-price" />
              <Input type="number" placeholder="Max ₹" value={filters.max_price} onChange={e => updateFilter('max_price', e.target.value)} className="h-11 bg-secondary/50 border-transparent" data-testid="filter-max-price" />
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1,2,3,4,5,6].map(i => (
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
      ) : vehicles.length === 0 ? (
        <div className="text-center py-20">
          <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-heading text-xl font-semibold">No vehicles found</h3>
          <p className="text-muted-foreground mt-2">Try adjusting your filters or search terms</p>
          <Button variant="outline" className="mt-4 rounded-full" onClick={clearFilters}>Clear Filters</Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {vehicles.map(v => <VehicleCard key={v.id} vehicle={v} />)}
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-12" data-testid="pagination">
              <Button variant="outline" className="rounded-full" disabled={page <= 1} onClick={() => fetchVehicles(page - 1)}>Previous</Button>
              <span className="text-sm text-muted-foreground px-4">Page {page} of {pages}</span>
              <Button variant="outline" className="rounded-full" disabled={page >= pages} onClick={() => fetchVehicles(page + 1)}>Next</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
