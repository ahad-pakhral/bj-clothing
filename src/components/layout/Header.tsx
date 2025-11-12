'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetClose, SheetDescription } from '@/components/ui/sheet';
import { Menu, Search, Heart, ShoppingBag, User, LogOut, ShieldCheck, Loader2, X, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCartWishlist } from '@/hooks/use-cart-wishlist';
import { useToast } from '@/hooks/use-toast';
import { useRouter, usePathname } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { useState, useEffect, useRef, useCallback } from 'react';
import type { SiteSettings, HeaderLink } from '@/types';
import { getSiteSettings } from '@/services/homepageConfigService';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/components/ui/dropdown-menu';
import { useIsMobile } from '@/hooks/use-mobile';
import { useTheme } from '@/components/theme/ThemeProvider';
import { getAllCategoryOptions } from '@/services/categoryService';
import { getAllCollectionOptions } from '@/services/collectionService';
import { getAllDropOptions } from '@/services/dropService';
import { ChevronRight, ArrowLeft } from 'lucide-react';


const defaultNavLinks: HeaderLink[] = [
  { href: '/', text: 'Home' },
  { href: '/shop', text: 'Shop' },
  { href: '/collections', text: 'Collections' },
  { href: '/categories', text: 'Categories' },
  { href: '/drops', text: 'Drops' },
];

export function Header() {
  const { currentUser, loading: authLoading, logOut } = useAuth();
  const { getCartItemCount, getWishlistItemCount, isClient } = useCartWishlist();
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const isMobile = useIsMobile();
  const { theme } = useTheme();
  
  const ButtonComponent = Button;
  
  // State for Desktop search
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const [desktopSearchTerm, setDesktopSearchTerm] = useState('');
  const desktopSearchContainerRef = useRef<HTMLDivElement>(null);
  const desktopSearchFormRef = useRef<HTMLFormElement>(null);
  
  // State for Mobile Menu & Search
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mobileSearchTerm, setMobileSearchTerm] = useState('');
  
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [isBannerVisible, setIsBannerVisible] = useState(false);
  const [isBannerClosing, setIsBannerClosing] = useState(false);
  
  // Hierarchical navigation state
  const [navHierarchy, setNavHierarchy] = useState<Map<string, HeaderLink[]>>(new Map());
  const [loadingChildren, setLoadingChildren] = useState<Set<string>>(new Set());
  const [mobileMenuStack, setMobileMenuStack] = useState<Array<{ title: string; items: HeaderLink[] }>>([]);

  const handleDesktopSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (desktopSearchTerm.trim()) {
      router.push(`/shop?q=${encodeURIComponent(desktopSearchTerm.trim())}`);
    } else {
      router.push('/shop');
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (
            desktopSearchContainerRef.current && 
            !desktopSearchContainerRef.current.contains(event.target as Node)
        ) {
            setIsSearchVisible(false);
        }
    };

    if (isSearchVisible) {
        document.addEventListener('mousedown', handleClickOutside);
    } else {
        document.removeEventListener('mousedown', handleClickOutside);
    }

    return () => {
        document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSearchVisible]);
  
  const handleMobileSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMobileSearchOpen(false);
    if (mobileSearchTerm.trim()) {
        router.push(`/shop?q=${encodeURIComponent(mobileSearchTerm.trim())}`);
    } else {
        router.push('/shop');
    }
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const fetchSettings = async () => {
        try {
            setLoadingSettings(true);
            const settings = await getSiteSettings();
            setSiteSettings(settings);
            
            // Check if banner should be visible based on localStorage
            if (settings?.showSiteBanner && settings?.siteBannerText) {
                const dismissedBannerText = localStorage.getItem('dismissedBannerText');
                // Show banner if it hasn't been dismissed, or if the text has changed
                setIsBannerVisible(dismissedBannerText !== settings.siteBannerText);
            } else {
                setIsBannerVisible(false);
            }
        } catch (error) {
            console.error("Failed to load site settings for Header:", error);
            setSiteSettings({ showSiteBanner: false, headerConfig: { links: defaultNavLinks } });
            setIsBannerVisible(false);
        } finally {
            setLoadingSettings(false);
        }
    };
    fetchSettings();
  }, []);

  const handleDismissBanner = () => {
    if (siteSettings?.siteBannerText) {
      // Start closing animation
      setIsBannerClosing(true);
      // After animation completes, save to localStorage and hide
      setTimeout(() => {
        localStorage.setItem('dismissedBannerText', siteSettings.siteBannerText);
        setIsBannerVisible(false);
        setIsBannerClosing(false);
      }, 300); // Match animation duration
    }
  };

  const cartItemCount = getCartItemCount();
  const wishlistItemCount = getWishlistItemCount();

  const handleLogout = async () => {
    try {
      await logOut();
      toast({ title: "Logged Out", description: "You have been successfully logged out." });
      router.push('/');
    } catch (error) {
      console.error("Logout failed in header", error);
      toast({ title: "Logout Failed", description: "Could not log you out. Please try again.", variant: "destructive" });
    }
  };

  const navLinks = siteSettings?.headerConfig?.links || defaultNavLinks;

  // Function to check if a link is a parent page that should have children
  const isParentPage = (href: string): boolean => {
    return href === '/categories' || href === '/collections' || href === '/drops';
  };

  // Function to get children for a parent page
  const getChildrenForParent = async (href: string): Promise<HeaderLink[]> => {
    if (href === '/categories') {
      const categories = await getAllCategoryOptions();
      return categories.map(cat => ({ text: cat.name, href: `/categories/${cat.id}` }));
    } else if (href === '/collections') {
      const collections = await getAllCollectionOptions();
      return collections.map(col => ({ text: col.name, href: `/collections/${col.id}` }));
    } else if (href === '/drops') {
      const drops = await getAllDropOptions();
      return drops.map(drop => ({ text: drop.name, href: `/drops/${drop.id}` }));
    }
    return [];
  };

  // Load children for parent pages
  useEffect(() => {
    const loadChildren = async () => {
      const parentLinks = navLinks.filter(link => isParentPage(link.href));
      const newHierarchy = new Map<string, HeaderLink[]>();
      
      for (const link of parentLinks) {
        setLoadingChildren(prev => new Set(prev).add(link.href));
        try {
          const children = await getChildrenForParent(link.href);
          newHierarchy.set(link.href, children);
        } catch (error) {
          console.error(`Error loading children for ${link.href}:`, error);
          newHierarchy.set(link.href, []);
        } finally {
          setLoadingChildren(prev => {
            const next = new Set(prev);
            next.delete(link.href);
            return next;
          });
        }
      }
      
      if (newHierarchy.size > 0) {
        setNavHierarchy(newHierarchy);
      }
    };

    if (navLinks.length > 0) {
      loadChildren();
    }
  }, [navLinks]);

  // Check if a link has children (direct or nested)
  const hasChildren = (link: HeaderLink): boolean => {
    const directChildren = navHierarchy.get(link.href) || [];
    if (directChildren.length > 0) return true;
    
    // Check if any child is also a parent page with children
    return directChildren.some(child => {
      if (isParentPage(child.href)) {
        return (navHierarchy.get(child.href) || []).length > 0;
      }
      return false;
    });
  };

  // Get children for a link
  const getLinkChildren = (link: HeaderLink): HeaderLink[] => {
    return navHierarchy.get(link.href) || [];
  };

  // Render nested dropdown menu item (recursive for multi-level)
  const renderNestedDropdownItem = (link: HeaderLink): React.ReactNode => {
    const children = getLinkChildren(link);
    const hasSubChildren = children.length > 0;

    if (!hasSubChildren) {
      return (
        <DropdownMenuItem key={link.href} asChild>
          <Link href={link.href}>{link.text}</Link>
        </DropdownMenuItem>
      );
    }

    return (
      <DropdownMenuSub key={link.href}>
        <DropdownMenuSubTrigger>
          <Link href={link.href} className="flex-1">{link.text}</Link>
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="min-w-[200px]">
          {children.map(child => renderNestedDropdownItem(child))}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    );
  };

  // Handle mobile menu item click
  const handleMobileMenuItemClick = (link: HeaderLink, e: React.MouseEvent) => {
    const children = getLinkChildren(link);
    if (children.length > 0) {
      e.preventDefault();
      setMobileMenuStack(prev => [...prev, { title: link.text, items: children }]);
    }
  };

  // Handle mobile menu back navigation
  const handleMobileMenuBack = () => {
    setMobileMenuStack(prev => prev.slice(0, -1));
  };

  // Get current mobile menu items
  const getCurrentMobileMenuItems = (): HeaderLink[] => {
    if (mobileMenuStack.length > 0) {
      return mobileMenuStack[mobileMenuStack.length - 1].items;
    }
    return navLinks;
  };

  // Get current mobile menu title
  const getCurrentMobileMenuTitle = (): string => {
    if (mobileMenuStack.length > 0) {
      return mobileMenuStack[mobileMenuStack.length - 1].title;
    }
    return 'Menu';
  };
  
  const renderMobileMenuAuth = () => {
    if (!mounted || authLoading) {
      return (
        <div className="border-t p-4 border-border">
          <div className="flex items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        </div>
      );
    }
    if (currentUser) {
        return (
             <div className="border-t p-4 border-border">
                <div className="flex items-center gap-3 mb-4 w-full text-left">
                    <Avatar className="w-10 h-10">
                        <AvatarImage src={`https://avatar.vercel.sh/${currentUser.email}.png`} alt={currentUser.displayName || currentUser.email || 'User'} />
                        <AvatarFallback className="text-sm bg-muted text-muted-foreground">
                            {currentUser.displayName ? currentUser.displayName.charAt(0).toUpperCase() : currentUser.email?.charAt(0).toUpperCase()}
                        </AvatarFallback>
                    </Avatar>
                    <div>
                        <p className="font-semibold">{currentUser.displayName}</p>
                        <p className="text-xs text-muted-foreground">{currentUser.email}</p>
                    </div>
                </div>

                <div className="space-y-2">
                    <SheetClose asChild><Button variant="outline" className="w-full justify-start" asChild><Link href="/profile"><User className="mr-2 h-4 w-4" />Profile</Link></Button></SheetClose>
                     {(currentUser.role === 'admin' || currentUser.role === 'super_admin') && (
                        <SheetClose asChild><Button variant="outline" className="w-full justify-start" asChild><Link href="/admin"><ShieldCheck className="mr-2 h-4 w-4" />Admin Panel</Link></Button></SheetClose>
                    )}
                    <SheetClose asChild><Button variant="outline" className="w-full justify-start" asChild><Link href="/wishlist"><Heart className="mr-2 h-4 w-4" />Wishlist</Link></Button></SheetClose>
                    <SheetClose asChild><Button variant="destructive" className="w-full justify-start" onClick={handleLogout}><LogOut className="mr-2 h-4 w-4" />Logout</Button></SheetClose>
                </div>
            </div>
        )
    }
    return (
        <div className="border-t p-4 space-y-2 border-border">
            <SheetClose asChild><Button asChild className="w-full"><Link href="/login">Login</Link></Button></SheetClose>
            <SheetClose asChild><Button variant="outline" asChild className="w-full"><Link href="/signup">Sign Up</Link></Button></SheetClose>
        </div>
    )
  }

  const handleDesktopSearchIconClick = () => {
    // Don't open desktop search on mobile
    if (isMobile) return;
    
    if (isSearchVisible) {
        desktopSearchFormRef.current?.requestSubmit();
    } else {
        setIsSearchVisible(true);
    }
  };

  // Close desktop search when switching to mobile
  useEffect(() => {
    if (isMobile && isSearchVisible) {
      setIsSearchVisible(false);
    }
  }, [isMobile, isSearchVisible]);

  // Close mobile search panel on page navigation
  useEffect(() => {
    setMobileSearchOpen(false);
  }, [pathname]);

  // Reset mobile menu stack when menu closes
  useEffect(() => {
    if (!isMobileMenuOpen) {
      setMobileMenuStack([]);
    }
  }, [isMobileMenuOpen]);

  return (
    <>
      {/* Site Banner Announcement */}
      {siteSettings?.showSiteBanner && siteSettings?.siteBannerText && isBannerVisible && (
        <div 
          className={cn(
            "w-full bg-muted border-b border-border/20 py-1.5 px-4 relative overflow-hidden transition-all duration-300 ease-in-out",
            isBannerClosing ? "opacity-0 -translate-y-full max-h-0" : "opacity-100 translate-y-0 max-h-12"
          )}
          style={{ 
            height: isBannerClosing ? '0' : 'auto',
            backgroundColor: 'hsl(var(--light-gray))'
          }}
        >
          <div className="container mx-auto">
            <div className="flex items-center justify-center gap-2">
              <p className="text-center text-xs font-light text-gallery-body leading-tight flex-1" style={{ color: 'hsl(var(--muted-black))' }}>
                {siteSettings.siteBannerText}
              </p>
              <ButtonComponent
                variant="ghost"
                size="icon"
                onClick={handleDismissBanner}
                className="h-5 w-5 ml-1 opacity-50 hover:opacity-70 transition-opacity flex-shrink-0"
                aria-label="Dismiss banner"
              >
                <X className="h-3 w-3" />
              </ButtonComponent>
            </div>
          </div>
        </div>
      )}
      <header className="relative top-0 z-50 w-full border-b border-border/40 bg-background">
          <div className="container flex h-20 items-center px-0">
              <div className="grid grid-cols-3 items-center w-full gap-1 sm:gap-2 md:gap-4">
                  <div className="flex items-center justify-start gap-1 min-w-0 max-w-[40%]">
                      {/* Mobile Hamburger Menu */}
                      <div className="md:hidden">
                          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                              <SheetTrigger asChild>
                                  <ButtonComponent variant="ghost" size="icon" aria-label="Open menu" className="w-10 h-10"><Menu className="h-5 w-5" /></ButtonComponent>
                              </SheetTrigger>
                              <SheetContent side="left" className="w-full max-w-sm flex flex-col p-0 bg-card border-r">
                                  <SheetHeader className="p-6 pb-4 border-b">
                                      <div className="flex items-center gap-2">
                                        {mobileMenuStack.length > 0 && (
                                          <ButtonComponent 
                                            variant="ghost" 
                                            size="icon" 
                                            onClick={handleMobileMenuBack}
                                            className="h-8 w-8 -ml-2"
                                          >
                                            <ArrowLeft className="h-5 w-5"/>
                                            <span className="sr-only">Back</span>
                                          </ButtonComponent>
                                        )}
                                        <SheetTitle className="font-headline text-2xl text-primary flex-1">
                                          {getCurrentMobileMenuTitle()}
                                        </SheetTitle>
                                      </div>
                                      <SheetDescription className="sr-only">Main navigation menu</SheetDescription>
                                      <SheetClose asChild>
                                        <ButtonComponent variant="ghost" size="icon" className="absolute right-4 top-4 h-8 w-8">
                                          <X className="h-5 w-5"/>
                                          <span className="sr-only">Close</span>
                                        </ButtonComponent>
                                      </SheetClose>
                                  </SheetHeader>
                                  <nav className="flex flex-col p-4 flex-grow overflow-y-auto">
                                      {getCurrentMobileMenuItems().map((link) => {
                                        const children = getLinkChildren(link);
                                        const hasSubItems = children.length > 0;
                                        
                                        if (hasSubItems) {
                                          return (
                                            <button
                                              key={link.href}
                                              onClick={(e) => handleMobileMenuItemClick(link, e)}
                                              className="group flex items-center justify-between gap-4 py-3 text-lg font-medium rounded-md transition-colors hover:bg-accent hover:text-accent-foreground text-left w-full"
                                            >
                                              <span>{link.text}</span>
                                              <ChevronRight className="h-5 w-5 opacity-50" />
                                            </button>
                                          );
                                        }
                                        
                                        return (
                                          <SheetClose asChild key={link.href}>
                                            <a 
                                              href={link.href} 
                                              className="group flex items-center gap-4 py-3 text-lg font-medium rounded-md transition-colors hover:bg-accent hover:text-accent-foreground"
                                            >
                                              <span>{link.text}</span>
                                            </a>
                                          </SheetClose>
                                        );
                                      })}
                                  </nav>
                                  {mobileMenuStack.length === 0 && renderMobileMenuAuth()}
                              </SheetContent>
                          </Sheet>
                      </div>
                      
                       {/* Desktop Icons */}
                       <div className="hidden md:flex items-center justify-start gap-1">
                           { !mounted || authLoading ? (
                             <div className="w-10 h-10 flex items-center justify-center"><Loader2 className="h-5 w-5 animate-spin" /></div>
                          ): currentUser ? (
                           <DropdownMenu>
                               <DropdownMenuTrigger asChild>
                                   <ButtonComponent variant="ghost" size="icon" aria-label="User Profile" className="w-10 h-10">
                                     <User className="h-5 w-5" />
                                   </ButtonComponent>
                               </DropdownMenuTrigger>
                               <DropdownMenuContent className="w-56 bg-card border" align="end" forceMount>
                                   <DropdownMenuLabel className="font-normal">
                                   <div className="flex flex-col space-y-1">
                                       <p className="text-sm font-medium leading-none">{currentUser.displayName}</p>
                                       <p className="text-xs leading-none text-muted-foreground">
                                       {currentUser.email}
                                       </p>
                                   </div>
                                   </DropdownMenuLabel>
                                   <DropdownMenuSeparator className="bg-border" />
                                   <DropdownMenuItem asChild><Link href="/profile"><User className="mr-2 h-4 w-4" />Profile</Link></DropdownMenuItem>
                                   {(currentUser.role === 'admin' || currentUser.role === 'super_admin') && (
                                        <DropdownMenuItem asChild><Link href="/admin"><ShieldCheck className="mr-2 h-4 w-4" />Admin Panel</Link></DropdownMenuItem>
                                   )}
                                   <DropdownMenuSeparator className="bg-border" />
                                   <DropdownMenuItem onClick={handleLogout}><LogOut className="mr-2 h-4 w-4" />Logout</DropdownMenuItem>
                               </DropdownMenuContent>
                           </DropdownMenu>
                          ) : (
                            <ButtonComponent variant="ghost" size="icon" aria-label="User Profile" className="w-10 h-10" onClick={() => router.push("/login")}>
                               <User className="h-5 w-5" />
                            </ButtonComponent>
                         )}

                         <div ref={desktopSearchContainerRef} className="hidden md:flex items-center justify-start gap-1">
                             {isSearchVisible ? (
                                 <div className="relative transition-all duration-300 ease-in-out w-48 md:w-64 lg:w-80 opacity-100">
                                     <form 
                                         ref={desktopSearchFormRef}
                                         onSubmit={handleDesktopSearchSubmit}
                                         className="w-full"
                                     >
                                         <Input
                                             type="search"
                                             placeholder="Search for products..."
                                             value={desktopSearchTerm}
                                             onChange={(e) => setDesktopSearchTerm(e.target.value)}
                                             className="pr-8 h-10 w-full"
                                             autoFocus={!isMobile}
                                             readOnly={isMobile}
                                             tabIndex={isMobile ? -1 : 0}
                                         />
                                         <button 
                                             type="submit" 
                                             className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                             aria-label="Submit search"
                                         >
                                             <Search className="h-4 w-4" />
                                         </button>
                                     </form>
                                 </div>
                             ) : (
                                 <ButtonComponent
                                     type="button"
                                     variant="ghost"
                                     size="icon"
                                     onClick={handleDesktopSearchIconClick}
                                     className="w-10 h-10"
                                     aria-label="Open search"
                                 >
                                     <Search className="h-5 w-5" />
                                 </ButtonComponent>
                             )}
                         </div>
                       </div>
                       
                       {/* Mobile Search Icon */}
                       <div className="flex md:hidden items-center justify-start gap-1 min-w-0">
                           <ButtonComponent
                                variant="ghost"
                                size="icon"
                                onClick={() => setMobileSearchOpen(true)}
                                aria-label="Open mobile search"
                                className="w-10 h-10"
                           >
                               <Search className="h-5 w-5" />
                           </ButtonComponent>
                       </div>
                  </div>

                  <div className="flex flex-col items-center justify-center col-start-2 min-w-[20%]">
                      <Link href="/" className="logo-quiet text-lg sm:text-xl md:text-xl">
                          <span className="font-logo">bj clothing</span>
                      </Link>
                      <nav className="hidden md:flex items-center justify-center gap-10 text-sm font-light mt-4 tracking-wide">
                          {navLinks.map((link) => {
                            const children = getLinkChildren(link);
                            const hasSubItems = children.length > 0;
                            
                            if (hasSubItems) {
                              return (
                                <DropdownMenu key={link.href}>
                                  <DropdownMenuTrigger asChild>
                                    <button
                                      className={cn(
                                        "transition-opacity hover:opacity-60 font-light text-gallery-body flex items-center gap-1",
                                        pathname === link.href ? "opacity-100" : "opacity-70"
                                      )}
                                    >
                                      {link.text.toLowerCase()}
                                      <ChevronRight className="h-3 w-3 rotate-90" />
                                    </button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent 
                                    align="start" 
                                    className="min-w-[200px] bg-card border"
                                  >
                                    {loadingChildren.has(link.href) ? (
                                      <DropdownMenuItem disabled>
                                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                        Loading...
                                      </DropdownMenuItem>
                                    ) : (
                                      <>
                                        <DropdownMenuItem asChild>
                                          <Link href={link.href} className="font-semibold">
                                            View All {link.text}
                                          </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        {children.map(child => renderNestedDropdownItem(child))}
                                      </>
                                    )}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              );
                            }
                            
                            return (
                              <Link 
                                key={link.href} 
                                href={link.href} 
                                className={cn(
                                  "transition-opacity hover:opacity-60 font-light text-gallery-body", 
                                  pathname === link.href ? "opacity-100" : "opacity-70"
                                )}
                              >
                                {link.text.toLowerCase()}
                              </Link>
                            );
                          })}
                      </nav>
                  </div>

                  <div className="flex items-center justify-end gap-1 col-start-3 min-w-0 max-w-[40%] ml-auto">
                      <ButtonComponent variant="ghost" size="icon" aria-label="Wishlist" className="w-10 h-10" onClick={() => router.push("/wishlist")}>
                          <Heart className="h-5 w-5" />
                          {isClient && wishlistItemCount > 0 && (<Badge variant="destructive" className="h-4 w-4 min-w-fit p-0.5 text-xs flex items-center justify-center rounded-full">{wishlistItemCount}</Badge>)}
                      </ButtonComponent>
                      <ButtonComponent variant="ghost" size="icon" aria-label="Shopping Cart" className="w-10 h-10" onClick={() => router.push("/cart")}>
                          <ShoppingBag className="h-5 w-5" />
                          {isClient && cartItemCount > 0 && (
                          <Badge variant="destructive" className="h-4 w-4 min-w-fit p-0.5 text-xs flex items-center justify-center rounded-full">
                              {cartItemCount}
                          </Badge>
                          )}
                      </ButtonComponent>
                  </div>
              </div>
          </div>
      </header>
      
       {/* Mobile Search Panel */}
       {mobileSearchOpen && (
       <div className={cn(
            "md:hidden fixed left-0 w-full z-[60] transition-transform duration-300 ease-in-out bg-background border-b",
            isBannerVisible && !isBannerClosing ? "top-[32px]" : "top-0",
            "translate-y-0"
        )}>
            <form onSubmit={handleMobileSearchSubmit} className="flex h-20 w-full items-center px-4">
                <Input
                    type="text"
                    inputMode="search"
                    placeholder="Search for products..."
                    value={mobileSearchTerm}
                    onChange={(e) => setMobileSearchTerm(e.target.value)}
                    className="h-10 flex-grow border-0 focus-visible:ring-0 bg-transparent"
                    autoFocus={mobileSearchOpen}
                    readOnly={!mobileSearchOpen}
                    tabIndex={mobileSearchOpen ? 0 : -1}
                />
                <button type="submit" aria-label="Submit search">
                    <Search className="h-5 w-5 text-muted-foreground" />
                </button>
                <button type="button" onClick={() => setMobileSearchOpen(false)} aria-label="Close search">
                    <X className="h-5 w-5 ml-4 text-muted-foreground" />
                </button>
            </form>
        </div>
        )}
    </>
  );
}
