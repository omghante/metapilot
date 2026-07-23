import axios from 'axios';

/**
 * Type-safe error message extraction utility
 * Use this instead of accessing err.response?.data?.detail directly with `any` type
 * 
 * @example
 * try {
 *   await api.createUser(data);
 * } catch (err: unknown) {
 *   setError(getErrorMessage(err));
 * }
 */
export function getErrorMessage(error: unknown, fallback = 'An unexpected error occurred'): string {
    // Handle Axios errors (most common in API calls)
    if (axios.isAxiosError(error)) {
        // Try common Django REST Framework error patterns
        const data = error.response?.data;
        
        if (typeof data === 'string') return data;
        if (data?.detail) return data.detail;
        if (data?.message) return data.message;
        if (data?.error) return data.error;
        
        // Handle field-level errors (e.g., { email: ["This field is required"] })
        if (typeof data === 'object' && data !== null) {
            const firstError = Object.entries(data).find(([, value]) => 
                Array.isArray(value) || typeof value === 'string'
            );
            if (firstError) {
                const [field, value] = firstError;
                const message = Array.isArray(value) ? value[0] : value;
                return `${field}: ${message}`;
            }
        }
        
        // Fallback to axios message
        return error.message || fallback;
    }
    
    // Handle standard Error objects
    if (error instanceof Error) {
        return error.message;
    }
    
    // Handle string errors
    if (typeof error === 'string') {
        return error;
    }
    
    // Unknown error type
    return fallback;
}

/**
 * Extract field-level errors from API response
 * Useful for form validation display
 * 
 * @example
 * const fieldErrors = getFieldErrors(err);
 * // Returns: { email: "This field is required", password: "Too short" }
 */
export function getFieldErrors(error: unknown): Record<string, string> | null {
    if (!axios.isAxiosError(error)) return null;
    
    const data = error.response?.data;
    if (typeof data !== 'object' || data === null) return null;
    
    const errors: Record<string, string> = {};
    
    for (const [field, value] of Object.entries(data)) {
        if (field === 'detail' || field === 'message' || field === 'error') continue;
        
        if (Array.isArray(value)) {
            errors[field] = value[0];
        } else if (typeof value === 'string') {
            errors[field] = value;
        }
    }
    
    return Object.keys(errors).length > 0 ? errors : null;
}

export default getErrorMessage;
