/**
 * Utility Functions
 * Helper functions used across the application
 */

/**
 * Format currency value
 */
export const formatCurrency = (value: number, currency = 'INR'): string => {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency,
    }).format(value);
};

/**
 * Format date to localized string
 */
export const formatDate = (date: Date | string, options?: Intl.DateTimeFormatOptions): string => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleDateString('en-IN', options);
};

/**
 * Format number with commas
 */
export const formatNumber = (value: number): string => {
    return new Intl.NumberFormat('en-IN').format(value);
};

/**
 * Truncate text with ellipsis
 */
export const truncateText = (text: string, maxLength: number): string => {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength) + '...';
};

/**
 * Debounce function
 */
export const debounce = <T extends (...args: unknown[]) => unknown>(
    func: T,
    wait: number
): ((...args: Parameters<T>) => void) => {
    let timeout: NodeJS.Timeout;
    return (...args: Parameters<T>) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    };
};

/**
 * Generate unique ID
 */
export const generateId = (): string => {
    return crypto.randomUUID();
};

/**
 * Capitalize first letter
 */
export const capitalize = (str: string): string => {
    return str.charAt(0).toUpperCase() + str.slice(1);
};

/**
 * Check if value is empty (null, undefined, empty string, empty array, empty object)
 */
export const isEmpty = (value: unknown): boolean => {
    if (value === null || value === undefined) return true;
    if (typeof value === 'string' && value.trim() === '') return true;
    if (Array.isArray(value) && value.length === 0) return true;
    if (typeof value === 'object' && Object.keys(value).length === 0) return true;
    return false;
};

/**
 * Smooth scroll to element by ID
 */
export const scrollToId = (id: string, offset = 80): void => {
    if (typeof window === 'undefined') return;

    // Remove # if present
    const cleanId = id.startsWith('#') ? id.substring(1) : id;
    const element = document.getElementById(cleanId);

    if (element) {
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - offset;

        window.scrollTo({
            top: offsetPosition,
            behavior: "smooth"
        });

        // Ensure the hash doesn't end up in the URL if called from an anchor
        // and handle clearing the hash if it was added by a normal anchor click
        setTimeout(() => {
            if (window.location.hash) {
                window.history.replaceState(null, '', window.location.pathname);
            }
        }, 100);
    }
};
