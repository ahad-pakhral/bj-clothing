"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { PanelLeft, X } from "lucide-react"

interface SimpleSidebarContextProps {
  isOpen: boolean
  isMobile: boolean
  toggle: () => void
  close: () => void
}

const SimpleSidebarContext = React.createContext<SimpleSidebarContextProps | null>(null)

function useSimpleSidebar() {
  const context = React.useContext(SimpleSidebarContext)
  if (!context) {
    throw new Error("useSimpleSidebar must be used within SimpleSidebarProvider")
  }
  return context
}

interface SimpleSidebarProviderProps {
  children: React.ReactNode
  className?: string
}

export function SimpleSidebarProvider({ children, className }: SimpleSidebarProviderProps) {
  const [isOpen, setIsOpen] = React.useState(false)
  const [isMobile, setIsMobile] = React.useState(false)

  const toggle = React.useCallback(() => {
    setIsOpen(prev => !prev)
  }, [])

  const close = React.useCallback(() => {
    setIsOpen(false)
  }, [])

  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    
    // Initial check
    checkMobile()
    
    // Add resize listener
    window.addEventListener('resize', checkMobile)
    
    // Keyboard shortcut listener
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'b' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        toggle()
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    
    return () => {
      window.removeEventListener('resize', checkMobile)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [toggle])

  const contextValue = React.useMemo(
    () => ({ isOpen, isMobile, toggle, close }),
    [isOpen, isMobile, toggle, close]
  )

  return (
    <SimpleSidebarContext.Provider value={contextValue}>
      <div className={cn("flex min-h-screen w-full", className)}>
        {children}
      </div>
    </SimpleSidebarContext.Provider>
  )
}

interface SimpleSidebarProps {
  children: React.ReactNode
  className?: string
}

export function SimpleSidebar({ children, className }: SimpleSidebarProps) {
  const { isOpen, isMobile, close } = useSimpleSidebar()

  if (isMobile) {
    return (
      <>
        {/* Mobile overlay */}
        {isOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 theme-glass:bg-black/30" // More transparent overlay for glass theme
            onClick={close}
          />
        )}
        
        {/* Mobile sidebar */}
        <div
          className={cn(
            "fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-200 ease-in-out",
            "theme-glass:bg-glass-effect theme-glass:border-0 bg-card border-r",
            isOpen ? "translate-x-0" : "-translate-x-full",
            className
          )}
        >
          <div className="flex h-full flex-col">
            {children}
          </div>
        </div>
      </>
    )
  }

  // Desktop sidebar
  return (
    <div
      className={cn(
        "hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0",
        "theme-glass:bg-glass-effect theme-glass:border-0 bg-card border-r",
        className
      )}
    >
      <div className="flex h-full flex-col">
        {children}
      </div>
    </div>
  )
}

export function SimpleSidebarHeader({ children, className }: { children: React.ReactNode, className?: string }) {
  return (
    <div className={cn(
      "flex items-center justify-between p-4",
      "theme-glass:glass-header theme-glass:border-0 border-b", // Apply glass header effect conditionally
      className
    )}>
      {children}
    </div>
  )
}

export function SimpleSidebarContent({ children, className }: { children: React.ReactNode, className?: string }) {
  return (
    <div className={cn("flex-1 overflow-y-auto p-4", className)}>
      {children}
    </div>
  )
}

export function SimpleSidebarTrigger({ className }: { className?: string }) {
  const { toggle } = useSimpleSidebar()
  
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      className={cn("h-7 w-7", className)}
    >
      <PanelLeft className="h-4 w-4" />
      <span className="sr-only">Toggle Sidebar</span>
    </Button>
  )
}

export function SimpleSidebarInset({ children, className }: { children: React.ReactNode, className?: string }) {
  return (
    <div className={cn("flex-1 md:ml-64", className)}>
      {children}
    </div>
  )
}

interface SimpleSidebarMenuProps {
  children: React.ReactNode
  className?: string
}

export function SimpleSidebarMenu({ children, className }: SimpleSidebarMenuProps) {
  return (
    <nav className={cn("space-y-1", className)}>
      {children}
    </nav>
  )
}

interface SimpleSidebarMenuItemProps {
  children: React.ReactNode
  onClick?: () => void
  isActive?: boolean
  className?: string
}

export function SimpleSidebarMenuItem({ children, onClick, isActive, className }: SimpleSidebarMenuItemProps) {
  const { close, isMobile } = useSimpleSidebar()
  
  const handleClick = () => {
    onClick?.()
    // Auto-close on mobile when item is clicked
    if (isMobile) {
      close()
    }
  }
  
  return (
    <button
      onClick={handleClick}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2 text-left text-sm rounded-md transition-colors",
        "theme-glass:glass-nav-link", // Apply glass nav link effect conditionally
        "hover:bg-accent hover:text-accent-foreground",
        "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
        isActive && "bg-accent text-accent-foreground font-medium",
        className
      )}
    >
      {children}
    </button>
  )
}