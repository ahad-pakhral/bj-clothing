
'use client';

import { SimpleAccordion, SimpleAccordionContent, SimpleAccordionItem, SimpleAccordionTrigger } from "@/components/ui/simple-accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import type { SelectOption } from "@/types";
import { getAllCategoryOptions } from "@/services/categoryService";
import { getAllCollectionOptions } from "@/services/collectionService";
import { getAllDropOptions } from "@/services/dropService";
import { getAllUniqueSizes } from "@/services/productService";
import { Skeleton } from "../ui/skeleton";
import { useToast } from "@/hooks/use-toast";

// Static options - can be made dynamic later if needed
const staticColors = ["Black", "Brown", "Tan", "Maroon", "Navy", "Beige", "Grey", "White"];
const staticMaterials = ["Leather", "Suede", "Velvet", "Brocade", "Synthetic", "Canvas"];
const staticOccasions = ["Wedding", "Formal", "Casual", "Festive", "Party", "Office"];

const PRICE_MIN = 0;
const PRICE_MAX = 25000;
const PRICE_STEP = 500;

export function FilterSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [categories, setCategories] = useState<SelectOption[]>([]);
  const [collections, setCollections] = useState<SelectOption[]>([]);
  const [drops, setDrops] = useState<SelectOption[]>([]);
  const [sizes, setSizes] = useState<SelectOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState({ categories: true, collections: true, drops: true, sizes: true });

  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedCollections, setSelectedCollections] = useState<string[]>([]);
  const [selectedDrops, setSelectedDrops] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [selectedOccasions, setSelectedOccasions] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<[number, number]>([PRICE_MIN, PRICE_MAX]);

  // Initialize filters from URL search params
  useEffect(() => {
    setSelectedCategories(searchParams.getAll('category') || []);
    setSelectedCollections(searchParams.getAll('collection') || []);
    setSelectedDrops(searchParams.getAll('drop') || []);
    setSelectedSizes(searchParams.getAll('size') || []);
    setSelectedColors(searchParams.getAll('color') || []);
    setSelectedMaterials(searchParams.getAll('material') || []);
    setSelectedOccasions(searchParams.getAll('occasion') || []);
    const minPrice = parseInt(searchParams.get('minPrice') || String(PRICE_MIN), 10);
    const maxPrice = parseInt(searchParams.get('maxPrice') || String(PRICE_MAX), 10);
    setPriceRange([minPrice, maxPrice]);
  }, [searchParams]);

  // Fetch dynamic options
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        setLoadingOptions(prev => ({ ...prev, categories: true }));
        const catRes = await getAllCategoryOptions();
        setCategories(catRes);
      } catch (e) { toast({ title: "Error", description: "Could not load categories for filtering.", variant: "destructive"}); }
      finally { setLoadingOptions(prev => ({ ...prev, categories: false })); }

      try {
        setLoadingOptions(prev => ({ ...prev, collections: true }));
        const colRes = await getAllCollectionOptions();
        setCollections(colRes);
      } catch (e) { toast({ title: "Error", description: "Could not load collections for filtering.", variant: "destructive"}); }
      finally { setLoadingOptions(prev => ({ ...prev, collections: false })); }
      
      try {
        setLoadingOptions(prev => ({ ...prev, drops: true }));
        const dropRes = await getAllDropOptions();
        setDrops(dropRes);
      } catch (e) { toast({ title: "Error", description: "Could not load drops for filtering.", variant: "destructive"}); }
      finally { setLoadingOptions(prev => ({ ...prev, drops: false })); }
      
      try {
        setLoadingOptions(prev => ({ ...prev, sizes: true }));
        const uniqueSizes = await getAllUniqueSizes();
        setSizes(uniqueSizes.map(size => ({ id: size, name: size })));
      } catch (e) { toast({ title: "Error", description: "Could not load sizes for filtering.", variant: "destructive"}); }
      finally { setLoadingOptions(prev => ({ ...prev, sizes: false })); }
    };
    fetchOptions();
  }, [toast]);

  const handleCheckboxChange = (setter: React.Dispatch<React.SetStateAction<string[]>>, value: string, checked: boolean) => {
    setter(prev => checked ? [...prev, value] : prev.filter(item => item !== value));
  };
  
  const handleApplyFilters = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString()); // Preserve existing params like 'q'
    
    // Helper to set array params
    const setArrayParam = (key: string, values: string[]) => {
      params.delete(key); // Clear existing before setting new ones
      values.forEach(value => params.append(key, value));
    };

    setArrayParam('category', selectedCategories);
    setArrayParam('collection', selectedCollections);
    setArrayParam('drop', selectedDrops);
    setArrayParam('size', selectedSizes);
    setArrayParam('color', selectedColors);
    setArrayParam('material', selectedMaterials);
    setArrayParam('occasion', selectedOccasions);

    if (priceRange[0] > PRICE_MIN) params.set('minPrice', String(priceRange[0])); else params.delete('minPrice');
    if (priceRange[1] < PRICE_MAX) params.set('maxPrice', String(priceRange[1])); else params.delete('maxPrice');
    
    router.push(`${pathname}?${params.toString()}`);
  }, [router, pathname, searchParams, selectedCategories, selectedCollections, selectedDrops, selectedSizes, selectedColors, selectedMaterials, selectedOccasions, priceRange]);

  const handleClearFilters = () => {
    setSelectedCategories([]);
    setSelectedCollections([]);
    setSelectedDrops([]);
    setSelectedSizes([]);
    setSelectedColors([]);
    setSelectedMaterials([]);
    setSelectedOccasions([]);
    setPriceRange([PRICE_MIN, PRICE_MAX]);
    const params = new URLSearchParams(searchParams.toString());
    ['category', 'collection', 'drop', 'size', 'color', 'material', 'occasion', 'minPrice', 'maxPrice'].forEach(key => params.delete(key));
    router.push(`${pathname}?${params.toString()}`);
  };

  const renderCheckboxGroup = (
    title: string, 
    options: {id: string, name: string}[], 
    selectedValues: string[], 
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    isLoading: boolean,
    valuePrefix: string // e.g., "category", "size"
  ) => (
    <SimpleAccordionItem value={valuePrefix}>
      <SimpleAccordionTrigger className="text-base font-semibold hover:text-primary">{title}</SimpleAccordionTrigger>
      <SimpleAccordionContent className="space-y-2 pt-2 max-h-60 overflow-y-auto">
        {isLoading ? (
          [...Array(3)].map((_, i) => <Skeleton key={i} className="h-6 w-3/4 my-1" />)
        ) : options.length === 0 ? (
           <p className="text-sm text-muted-foreground">No {title.toLowerCase()} available.</p>
        ) : (
          options.map((option) => (
            <div key={`${valuePrefix}-${option.id}`} className="flex items-center space-x-2">
              <Checkbox 
                id={`${valuePrefix}-${option.id}`} 
                checked={selectedValues.includes(option.id)} 
                onCheckedChange={(checked) => handleCheckboxChange(setter, option.id, !!checked)}
              />
              <Label htmlFor={`${valuePrefix}-${option.id}`} className="font-normal">{option.name}</Label>
            </div>
          ))
        )}
      </SimpleAccordionContent>
    </SimpleAccordionItem>
  );

  return (
    <aside className="w-full md:w-72 lg:w-80 space-y-6 p-4 border border-border rounded-lg shadow-sm bg-card">
      <h3 className="font-headline text-xl font-semibold text-primary">Filter Products</h3>
      
      <SimpleAccordion type="multiple" defaultValue={["price"]} className="w-full">
        <SimpleAccordionItem value="price">
          <SimpleAccordionTrigger className="text-base font-semibold hover:text-primary">Price Range</SimpleAccordionTrigger>
          <SimpleAccordionContent className="space-y-4 pt-3">
            <div>
              <Label htmlFor="minPriceSlider" className="text-sm text-muted-foreground">Min Price: PKR {priceRange[0].toLocaleString()}</Label>
              <Slider
                id="minPriceSlider"
                value={[priceRange[0]]}
                onValueChange={(value) => {
                  const newMin = value[0];
                  if (newMin <= priceRange[1]) {
                    setPriceRange([newMin, priceRange[1]]);
                  }
                }}
                max={PRICE_MAX} // Max for this slider is overall max
                min={PRICE_MIN}  // Min for this slider is overall min
                step={PRICE_STEP}
                className="my-2"
              />
            </div>
            <div>
              <Label htmlFor="maxPriceSlider" className="text-sm text-muted-foreground">Max Price: PKR {priceRange[1].toLocaleString()}</Label>
              <Slider
                id="maxPriceSlider"
                value={[priceRange[1]]}
                onValueChange={(value) => {
                  const newMax = value[0];
                  if (newMax >= priceRange[0]) {
                    setPriceRange([priceRange[0], newMax]);
                  }
                }}
                max={PRICE_MAX} // Max for this slider is overall max
                min={PRICE_MIN}  // Min for this slider is overall min
                step={PRICE_STEP}
                className="my-2"
              />
            </div>
          </SimpleAccordionContent>
        </SimpleAccordionItem>

        {renderCheckboxGroup("Categories", categories, selectedCategories, setSelectedCategories, loadingOptions.categories, "category")}
        {renderCheckboxGroup("Collections", collections, selectedCollections, setSelectedCollections, loadingOptions.collections, "collection")}
        {renderCheckboxGroup("Drops", drops, selectedDrops, setSelectedDrops, loadingOptions.drops, "drop")}
        {renderCheckboxGroup("Sizes", sizes, selectedSizes, setSelectedSizes, loadingOptions.sizes, "size")}
        {renderCheckboxGroup("Colors", staticColors.map(c => ({id: c, name: c})), selectedColors, setSelectedColors, false, "color")}
        {renderCheckboxGroup("Materials", staticMaterials.map(m => ({id: m, name: m})), selectedMaterials, setSelectedMaterials, false, "material")}
        {renderCheckboxGroup("Occasions", staticOccasions.map(o => ({id: o, name: o})), selectedOccasions, setSelectedOccasions, false, "occasion")}

      </SimpleAccordion>

      <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90" onClick={handleApplyFilters}>Apply Filters</Button>
      <Button variant="outline" className="w-full hover:bg-muted/50" onClick={handleClearFilters}>Clear Filters</Button>
    </aside>
  );
}

