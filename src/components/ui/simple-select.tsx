"use client"

import * as React from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

interface SimpleSelectContextProps {
  value: string
  onValueChange: (value: string) => void
  isOpen: boolean
  setIsOpen: (open: boolean) => void
}

const SimpleSelectContext = React.createContext<SimpleSelectContextProps | null>(null)

function useSimpleSelect() {
  const context = React.useContext(SimpleSelectContext)
  if (!context) {
    throw new Error("useSimpleSelect must be used within SimpleSelect")
  }
  return context
}

interface SimpleSelectProps {
  value: string
  onValueChange: (value: string) => void
  children: React.ReactNode
}

export function SimpleSelect({ value, onValueChange, children }: SimpleSelectProps) {
  const [isOpen, setIsOpen] = React.useState(false)
  
  const contextValue = React.useMemo(
    () => ({ value, onValueChange, isOpen, setIsOpen }),
    [value, onValueChange, isOpen]
  )

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      if (!target.closest('[data-simple-select]')) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  return (
    <SimpleSelectContext.Provider value={contextValue}>
      <div className="relative" data-simple-select>
        {children}
      </div>
    </SimpleSelectContext.Provider>
  )
}

interface SimpleSelectTriggerProps {
  className?: string
  children: React.ReactNode
}

export function SimpleSelectTrigger({ className, children }: SimpleSelectTriggerProps) {
  const { isOpen, setIsOpen } = useSimpleSelect()

  return (
    <button
      type="button"
      onClick={() => setIsOpen(!isOpen)}
      className={cn(
        "flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background",
        "placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      aria-expanded={isOpen}
    >
      {children}
      <ChevronDown className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")} />
    </button>
  )
}

interface SimpleSelectValueProps {
  placeholder?: string
}

export function SimpleSelectValue({ placeholder }: SimpleSelectValueProps) {
  const { value } = useSimpleSelect()
  
  return (
    <span className={cn(!value && "text-muted-foreground")}>
      {value || placeholder}
    </span>
  )
}

interface SimpleSelectContentProps {
  children: React.ReactNode
  className?: string
}

export function SimpleSelectContent({ children, className }: SimpleSelectContentProps) {
  const { isOpen } = useSimpleSelect()

  if (!isOpen) return null

  return (
    <div
      className={cn(
        "absolute top-full left-0 z-50 w-full mt-1 rounded-md border bg-popover text-popover-foreground shadow-md",
        "max-h-60 overflow-auto",
        className
      )}
    >
      {children}
    </div>
  )
}

interface SimpleSelectItemProps {
  value: string
  children: React.ReactNode
  className?: string
}

export function SimpleSelectItem({ value, children, className }: SimpleSelectItemProps) {
  const { value: selectedValue, onValueChange, setIsOpen } = useSimpleSelect()
  const isSelected = selectedValue === value

  const handleSelect = () => {
    onValueChange(value)
    setIsOpen(false)
  }

  return (
    <button
      type="button"
      onClick={handleSelect}
      className={cn(
        "relative flex w-full cursor-default select-none items-center rounded-sm py-2 px-3 text-sm outline-none",
        "hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground",
        isSelected && "bg-accent text-accent-foreground",
        className
      )}
    >
      {children}
    </button>
  )
}