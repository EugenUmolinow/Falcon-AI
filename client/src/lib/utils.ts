import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { format, isToday } from "date-fns"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format date/time intelligently:
 * - If today: show time only (e.g., "2:45 PM")
 * - If not today: show date only (e.g., "Nov 25, 2025")
 */
export function formatSmartDateTime(date: string | Date): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isToday(dateObj)) {
    return format(dateObj, 'h:mm a'); // "2:45 PM"
  }
  
  return format(dateObj, 'MMM d, yyyy'); // "Nov 25, 2025"
}
