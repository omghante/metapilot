/**
 * Logger Utility
 * Provides secure logging practices to prevent sensitive data leakage
 */

/**
 * Clean error object for secure logging
 * Removes sensitive fields from axios errors and other objects
 */
const cleanError = (error: any): any => {
    if (!error) return error;

    // If it's an axios error, pick only safe fields
    if (error.isAxiosError || (error.config && error.response)) {
        return {
            message: error.message,
            name: error.name,
            status: error.response?.status,
            statusText: error.response?.statusText,
            url: error.config?.url,
            method: error.config?.method,
            code: error.code,
            // specifically excluding headers, config, and original request data
        };
    }

    // If it has a message, just return the message and name to be safe
    if (error instanceof Error) {
        return {
            message: error.message,
            name: error.name,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        };
    }

    // If it's a string, return as is
    if (typeof error === 'string') return error;

    // Otherwise, fallback to a generic message or string representation
    return String(error);
};

export const logger = {
    info: (message: string, ...args: any[]) => {
        // Info logs are generally safe, but we can still clean objects if needed
        console.log(`[INFO] ${message}`, ...args);
    },

    warn: (message: string, ...args: any[]) => {
        console.warn(`[WARN] ${message}`, ...args);
    },

    error: (message: string, error?: any, ...args: any[]) => {
        const cleaned = error ? cleanError(error) : undefined;

        if (cleaned) {
            console.error(`[ERROR] ${message}`, cleaned, ...args);
        } else {
            console.error(`[ERROR] ${message}`, ...args);
        }
    },

    debug: (message: string, ...args: any[]) => {
        if (process.env.NODE_ENV === 'development') {
            console.debug(`[DEBUG] ${message}`, ...args);
        }
    },
};

export default logger;
