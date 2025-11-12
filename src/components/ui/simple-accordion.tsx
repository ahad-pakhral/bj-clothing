"use client"

import * as React from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

interface SimpleAccordionContextProps {
  type: "single" | "multiple"
  value: string | string[]
  onValueChange: (value: string | string[]) => void
}

const SimpleAccordionContext = React.createContext<SimpleAccordionContextProps | null>(null)

function useSimpleAccordion() {
  const context = React.useContext(SimpleAccordionContext)
  if (!context) {
    throw new Error("useSimpleAccordion must be used within SimpleAccordion")
  }
  return context
}

interface SimpleAccordionProps {
  type: "single" | "multiple"
  value?: string | string[]
  defaultValue?: string | string[]
  onValueChange?: (value: string | string[]) => void
  children: React.ReactNode
  className?: string
}

export function SimpleAccordion({ 
  type, 
  value: controlledValue, 
  defaultValue = type === "multiple" ? [] : "",
  onValueChange,
  children, 
  className 
}: SimpleAccordionProps) {
  const [internalValue, setInternalValue] = React.useState<string | string[]>(defaultValue)
  
  const value = controlledValue !== undefined ? controlledValue : internalValue
  
  const handleValueChange = React.useCallback((newValue: string | string[]) => {
    if (controlledValue === undefined) {
      setInternalValue(newValue)
    }
    onValueChange?.(newValue)
  }, [controlledValue, onValueChange])

  const contextValue = React.useMemo(
    () => ({ type, value, onValueChange: handleValueChange }),
    [type, value, handleValueChange]
  )

  return (
    <SimpleAccordionContext.Provider value={contextValue}>
      <div className={className}>
        {children}
      </div>
    </SimpleAccordionContext.Provider>
  )
}

interface SimpleAccordionItemProps {
  value: string
  children: React.ReactNode
  className?: string
}

export function SimpleAccordionItem({ value: itemValue, children, className }: SimpleAccordionItemProps) {
  const { type, value, onValueChange } = useSimpleAccordion()
  
  const isOpen = type === "multiple" 
    ? Array.isArray(value) && value.includes(itemValue)
    : value === itemValue

  const toggleItem = () => {
    if (type === "multiple") {
      const currentArray = Array.isArray(value) ? value : []
      const newValue = isOpen 
        ? currentArray.filter(v => v !== itemValue)
        : [...currentArray, itemValue]
      onValueChange(newValue)
    } else {
      onValueChange(isOpen ? "" : itemValue)
    }
  }

  return (
    <div className={cn("border-b", className)} data-state={isOpen ? "open" : "closed"}>
      {React.Children.map(children, child => {
        if (React.isValidElement(child)) {
          if (child.type === SimpleAccordionTrigger) {
            return React.cloneElement(child, { onClick: toggleItem, isOpen } as any)
          }
          if (child.type === SimpleAccordionContent) {
            return React.cloneElement(child, { isOpen } as any)
          }
        }
        return child
      })}
    </div>
  )
}

interface SimpleAccordionTriggerProps {
  children: React.ReactNode
  className?: string
  onClick?: () => void
  isOpen?: boolean
}

export function SimpleAccordionTrigger({ 
  children, 
  className, 
  onClick,
  isOpen 
}: SimpleAccordionTriggerProps) {
  return (
    <div className="flex">
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "flex flex-1 items-center justify-between py-4 font-medium transition-all hover:underline [&[data-state=open]>svg]:rotate-180",
          className
        )}
        data-state={isOpen ? "open" : "closed"}
      >
        {children}
        <ChevronDown className={cn(
          "h-4 w-4 shrink-0 transition-transform duration-200",
          isOpen && "rotate-180"
        )} />
      </button>
    </div>
  )
}

interface SimpleAccordionContentProps {
  children: React.ReactNode
  className?: string
  isOpen?: boolean
}

export function SimpleAccordionContent({ 
  children, 
  className, 
  isOpen 
}: SimpleAccordionContentProps) {
  if (!isOpen) return null

  return (
    <div className="overflow-hidden text-sm">
      <div className={cn("pb-4 pt-0", className)}>
        {children}
      </div>
    </div>
  )
}