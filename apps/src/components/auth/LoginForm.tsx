"use client";

import { useState } from "react";
import { Loader2, Eye, EyeOff, Lock } from "lucide-react";
import { useAuth } from "@/context/auth";
import { useRouter, useSearchParams } from "next/navigation";

import axios from "axios";
import Link from "next/link";

export interface LoginMessage {
    type: "error" | "success";
    text: string;
}

interface LoginFormProps {
    onSuccess?: () => void;
    onMessage?: (message: LoginMessage | null) => void;
    className?: string;
    isModal?: boolean;
}

export default function LoginForm({ onSuccess, onMessage, className = "", isModal = false }: LoginFormProps) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const { login, isLoading } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get('callbackUrl');

    const getLoginErrorMessage = (err: unknown): string => {
        if (axios.isAxiosError(err)) {
            const status = err.response?.status;

            if (status === 400) {
                return "Please enter both email and password.";
            }
            if (status === 401) {
                return "Invalid email or password. Please check your credentials and try again.";
            }
            if (status === 403) {
                return "Unable to sign in. Please contact your administrator or support.";
            }
        }
        return "Something went wrong. Please try again later.";
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        onMessage?.(null);

        try {
            await login(email, password);

            onMessage?.({ type: "success", text: "Login successful! Redirecting to your workspace..." });

            if (onSuccess) onSuccess();

            const storedCallback = typeof window !== 'undefined' ? sessionStorage.getItem('authCallbackUrl') : null;
            const targetUrl = callbackUrl || storedCallback || '/dashboard';

            if (typeof window !== 'undefined') {
                sessionStorage.removeItem('authCallbackUrl');
            }

            router.push(targetUrl);
        } catch (err: unknown) {
            const errorText = getLoginErrorMessage(err);
            onMessage?.({ type: "error", text: errorText });
        }
    };

    return (
        <div className={`w-full ${className}`}>
            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                    <label className="block text-xs font-bold font-heading uppercase tracking-wider text-slate-300">
                        Work Email
                    </label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="w-full px-4 py-3 rounded-xl border border-slate-800 bg-slate-950/80 focus:border-[#0059CF] focus:ring-2 focus:ring-[#0059CF]/30 outline-none transition-all text-slate-100 placeholder:text-slate-500 text-sm font-medium"
                        placeholder="name@company.com"
                    />
                </div>

                <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <label className="block text-xs font-bold font-heading uppercase tracking-wider text-slate-300">
                            Password
                        </label>
                        <Link
                            href="/auth/forgot-password"
                            className="text-xs text-blue-400 hover:text-blue-300 font-semibold transition-colors"
                        >
                            Forgot password?
                        </Link>
                    </div>
                    <div className="relative group">
                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                            <Lock size={16} />
                        </div>
                        <input
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="w-full px-4 py-3 pl-11 pr-12 rounded-xl border border-slate-800 bg-slate-950/80 focus:border-[#0059CF] focus:ring-2 focus:ring-[#0059CF]/30 outline-none transition-all text-slate-100 placeholder:text-slate-500 text-sm font-medium"
                            placeholder="••••••••"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors p-1"
                        >
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3.5 bg-[#0059CF] hover:bg-[#004ab3] text-white rounded-xl transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100 font-bold font-heading text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#0059CF]/25 hover:shadow-[#0059CF]/40"
                >
                    {isLoading ? (
                        <Loader2 className="animate-spin" size={18} />
                    ) : (
                        <>
                            Sign in to Workspace
                        </>
                    )}
                </button>
            </form>

            <div className="mt-6 text-center">
                <p className="text-xs text-slate-400 font-medium">
                    Don't have an account?{" "}
                    <Link href="/auth/register" className="text-blue-400 font-bold hover:text-blue-300 transition-colors">
                        Contact Sales
                    </Link>
                </p>
            </div>
        </div>
    );
}
