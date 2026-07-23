"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import {
    X, Plus, Trash2, Image, Video, Type, ChevronDown, ChevronUp,
    Loader2, CheckCircle2, AlertTriangle, Upload, FileText, Globe,
    Smile, Bold, Italic, Strikethrough, Code, GripVertical, ChevronLeft, Lock,
    LayoutGrid, ChevronRight, Copy
} from "lucide-react";
import { templatesService, MetaTemplateComponent, WhatsAppBusinessProfile } from "@/services/templates";
import { useAuth } from "@/context/auth";
import PhoneMockup from "@/components/templates/PhoneMockup";

interface CreateTemplateViewProps {
    onCancel: () => void;
    onCreated: () => void;
}

type Category = 'MARKETING' | 'UTILITY' | 'AUTHENTICATION';
type HeaderFormat = 'NONE' | 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'LOCATION';

interface ButtonItem {
    type: 'URL' | 'QUICK_REPLY' | 'PHONE_NUMBER';
    text: string;
    url?: string;
    phone_number?: string;
}

interface CarouselCard {
    headerMediaFile: File | null;
    headerMediaPreview: string;
    bodyText: string;
    buttons: ButtonItem[];
}

type TemplateType = 'standard' | 'carousel';

const LANGUAGES = [
    { code: 'en_US', label: 'English (US)' },
    { code: 'mr', label: 'Marathi' },
    { code: 'hi', label: 'Hindi' },
    { code: 'kn', label: 'Kannada' },
];

export default function CreateTemplateView({ onCancel, onCreated }: CreateTemplateViewProps) {
    const { user } = useAuth();
    const [businessProfile, setBusinessProfile] = useState<WhatsAppBusinessProfile | null>(null);

    // Fetch WhatsApp Business Profile on mount
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await templatesService.getBusinessProfile();
                if (res.success && res.profile) {
                    setBusinessProfile(res.profile);
                }
            } catch (error) {
                // Silently fail - profile picture is non-critical
            }
        };
        fetchProfile();
    }, []);

    // Template type
    const [templateType, setTemplateType] = useState<TemplateType>('standard');

    // Form state
    const [name, setName] = useState('');
    const [language, setLanguage] = useState('en_US');
    const [category, setCategory] = useState<Category>('MARKETING');
    const [headerFormat, setHeaderFormat] = useState<HeaderFormat>('NONE');
    const [headerText, setHeaderText] = useState('');
    const [bodyText, setBodyText] = useState('');
    const [footerText, setFooterText] = useState('');
    const [buttons, setButtons] = useState<ButtonItem[]>([]);
    const [draggedBtnIdx, setDraggedBtnIdx] = useState<number | null>(null);
    const [variableSamples, setVariableSamples] = useState<Record<string, string>>({});
    const [variableType, setVariableType] = useState<'text' | 'number'>('text');

    // Carousel state
    const [carouselCards, setCarouselCards] = useState<CarouselCard[]>([
        { headerMediaFile: null, headerMediaPreview: '', bodyText: '', buttons: [] },
        { headerMediaFile: null, headerMediaPreview: '', bodyText: '', buttons: [] },
    ]);
    const [activeCardIndex, setActiveCardIndex] = useState(0);
    const cardFileInputRefs = useRef<(HTMLInputElement | null)[]>([]);

    // Media
    const [headerMediaFile, setHeaderMediaFile] = useState<File | null>(null);
    const [headerMediaPreview, setHeaderMediaPreview] = useState<string>('');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // UI state
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [step, setStep] = useState<'form' | 'result'>('form');

    // Template name availability check
    const [nameAvailable, setNameAvailable] = useState<boolean | null>(null);
    const [checkingName, setCheckingName] = useState(false);

    // Debounced name availability check
    useEffect(() => {
        if (!name || name.length < 2 || validateName(name)) {
            setNameAvailable(null);
            return;
        }

        setCheckingName(true);
        const timer = setTimeout(async () => {
            try {
                const res = await templatesService.getTemplateStatus(name);
                // If found is true, the name is already in use
                setNameAvailable(!res.found);
            } catch (err: any) {
                // 502 or network error usually means template not found on Meta = available
                if (err?.response?.status === 502) {
                    setNameAvailable(true);
                } else {
                    setNameAvailable(null);
                }
            } finally {
                setCheckingName(false);
            }
        }, 500);

        return () => {
            clearTimeout(timer);
            setCheckingName(false);
        };
    }, [name]);

    // Validate template name
    const validateName = (value: string): string => {
        if (!value) return 'Template name is required';
        if (!/^[a-z][a-z0-9_]*$/.test(value)) return 'Only lowercase letters, numbers, underscores. Must start with a letter.';
        if (value.length > 512) return 'Maximum 512 characters';
        return '';
    };

    // Handle media file selection
    const handleMediaSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate type
        const allowedImage = ['image/jpeg', 'image/png', 'image/webp'];
        const allowedVideo = ['video/mp4', 'video/3gpp'];
        const allowedDoc = ['application/pdf'];
        const allowed = headerFormat === 'IMAGE' ? allowedImage :
            headerFormat === 'VIDEO' ? allowedVideo :
                headerFormat === 'DOCUMENT' ? allowedDoc :
                    [...allowedImage, ...allowedVideo, ...allowedDoc];

        if (!allowed.includes(file.type)) {
            setError(`Invalid file type. Allowed: ${allowed.join(', ')}`);
            return;
        }

        // Validate size
        const maxSize = file.type.startsWith('video/') ? 16 * 1024 * 1024 : 5 * 1024 * 1024;
        if (file.size > maxSize) {
            setError(`File too large. Maximum ${maxSize / (1024 * 1024)}MB`);
            return;
        }

        setHeaderMediaFile(file);
        setError('');

        // Create preview for images
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (ev) => setHeaderMediaPreview(ev.target?.result as string || '');
            reader.readAsDataURL(file);
        } else {
            setHeaderMediaPreview('');
        }
    };

    // Add button
    const addButton = (type: ButtonItem['type'] = 'URL') => {
        if (buttons.length >= 3) return;
        setButtons([...buttons, { type, text: '' }]);
    };

    // Drag constraints for buttons
    const handleDragStart = (e: React.DragEvent, idx: number) => {
        e.dataTransfer.effectAllowed = 'move';
        setDraggedBtnIdx(idx);
    };

    const handleDragOver = (e: React.DragEvent, idx: number) => {
        e.preventDefault();
        if (draggedBtnIdx === null || draggedBtnIdx === idx) return;
        const newButtons = [...buttons];
        const draggedItem = newButtons[draggedBtnIdx];
        newButtons.splice(draggedBtnIdx, 1);
        newButtons.splice(idx, 0, draggedItem);
        setDraggedBtnIdx(idx);
        setButtons(newButtons);
    };

    const handleDragEnd = () => {
        setDraggedBtnIdx(null);
    };

    // Update button
    const updateButton = (index: number, field: keyof ButtonItem, value: string) => {
        const updated = [...buttons];
        (updated[index] as any)[field] = value;
        setButtons(updated);
    };

    // Remove button
    const removeButton = (index: number) => {
        setButtons(buttons.filter((_, i) => i !== index));
    };

    // ========================================
    // CAROUSEL HELPERS
    // ========================================

    const addCarouselCard = () => {
        if (carouselCards.length >= 10) return;
        setCarouselCards([...carouselCards, { headerMediaFile: null, headerMediaPreview: '', bodyText: '', buttons: [] }]);
    };

    const removeCarouselCard = (index: number) => {
        if (carouselCards.length <= 2) return; // Min 2 cards
        const updated = carouselCards.filter((_, i) => i !== index);
        setCarouselCards(updated);
        if (activeCardIndex >= updated.length) setActiveCardIndex(updated.length - 1);
    };

    const updateCarouselCard = (index: number, field: keyof CarouselCard, value: any) => {
        const updated = [...carouselCards];
        (updated[index] as any)[field] = value;
        setCarouselCards(updated);
    };

    const handleCardMediaSelect = (cardIndex: number, file: File) => {
        const allowedImage = ['image/jpeg', 'image/png', 'image/webp'];
        const allowedVideo = ['video/mp4', 'video/3gpp'];
        const allowed = [...allowedImage, ...allowedVideo];

        if (!allowed.includes(file.type)) {
            setError(`Invalid file type for card ${cardIndex + 1}. Allowed: JPEG, PNG, WebP, MP4`);
            return;
        }

        const maxSize = file.type.startsWith('video/') ? 16 * 1024 * 1024 : 5 * 1024 * 1024;
        if (file.size > maxSize) {
            setError(`File too large for card ${cardIndex + 1}. Max ${maxSize / (1024 * 1024)}MB`);
            return;
        }

        setError('');
        // Use functional setter + bounds check in the async onload callback
        // to avoid a race condition if the user removes a card before the read completes.
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                setCarouselCards(prev => {
                    if (!prev[cardIndex]) return prev;
                    return prev.map((c, i) =>
                        i === cardIndex
                            ? { ...c, headerMediaFile: file, headerMediaPreview: ev.target?.result as string || '' }
                            : c
                    );
                });
            };
            reader.readAsDataURL(file);
        } else {
            setCarouselCards(prev => {
                if (!prev[cardIndex]) return prev;
                return prev.map((c, i) =>
                    i === cardIndex ? { ...c, headerMediaFile: file, headerMediaPreview: '' } : c
                );
            });
        }
    };

    const addCardButton = (cardIndex: number) => {
        const card = carouselCards[cardIndex];
        if (card.buttons.length >= 2) return; // Max 2 buttons per carousel card
        const updated = [...carouselCards];
        updated[cardIndex].buttons = [...card.buttons, { type: 'URL', text: '' }];
        setCarouselCards(updated);
    };

    const updateCardButton = (cardIndex: number, btnIndex: number, field: keyof ButtonItem, value: string) => {
        const updated = [...carouselCards];
        (updated[cardIndex].buttons[btnIndex] as any)[field] = value;
        setCarouselCards(updated);
    };

    const removeCardButton = (cardIndex: number, btnIndex: number) => {
        const updated = [...carouselCards];
        updated[cardIndex].buttons = updated[cardIndex].buttons.filter((_, i) => i !== btnIndex);
        setCarouselCards(updated);
    };

    // Build components array for Meta API
    const buildComponents = (): MetaTemplateComponent[] => {
        const components: MetaTemplateComponent[] = [];

        if (templateType === 'carousel') {
            // Carousel: Body (bubble text) + CAROUSEL component
            if (bodyText.trim()) {
                components.push({ type: 'BODY', text: bodyText.trim() });
            }

            const carouselComponent: MetaTemplateComponent = {
                type: 'CAROUSEL',
                cards: carouselCards.map(card => {
                    const cardComponents: MetaTemplateComponent[] = [];

                    // Each card MUST have a HEADER (IMAGE or VIDEO)
                    const format = card.headerMediaFile?.type.startsWith('video/') ? 'VIDEO' : 'IMAGE';
                    cardComponents.push({ type: 'HEADER', format });

                    // Card body
                    if (card.bodyText.trim()) {
                        cardComponents.push({ type: 'BODY', text: card.bodyText.trim() });
                    }

                    // Card buttons
                    const validBtns = card.buttons.filter(b => b.text.trim()).map(b => {
                        const btn: any = { type: b.type, text: b.text.trim() };
                        if (b.type === 'URL' && b.url) btn.url = b.url;
                        if (b.type === 'PHONE_NUMBER' && b.phone_number) btn.phone_number = b.phone_number;
                        return btn;
                    });
                    if (validBtns.length > 0) {
                        cardComponents.push({ type: 'BUTTONS', buttons: validBtns });
                    }

                    return { components: cardComponents };
                }),
            };
            components.push(carouselComponent);
            return components;
        }

        // Standard template
        // Header
        if (headerFormat === 'TEXT' && headerText.trim()) {
            components.push({ type: 'HEADER', format: 'TEXT', text: headerText.trim() });
        } else if (headerFormat === 'IMAGE') {
            components.push({ type: 'HEADER', format: 'IMAGE' });
        } else if (headerFormat === 'VIDEO') {
            components.push({ type: 'HEADER', format: 'VIDEO' });
        } else if (headerFormat === 'DOCUMENT') {
            components.push({ type: 'HEADER', format: 'DOCUMENT' });
        }

        // Body (required)
        if (bodyText.trim()) {
            components.push({ type: 'BODY', text: bodyText.trim() });
        }

        // Footer
        if (footerText.trim()) {
            components.push({ type: 'FOOTER', text: footerText.trim() });
        }

        // Buttons
        if (buttons.length > 0) {
            const validButtons = buttons
                .filter(b => b.text.trim())
                .map(b => {
                    const btn: any = { type: b.type, text: b.text.trim() };
                    if (b.type === 'URL' && b.url) btn.url = b.url;
                    if (b.type === 'PHONE_NUMBER' && b.phone_number) btn.phone_number = b.phone_number;
                    return btn;
                });
            if (validButtons.length > 0) {
                components.push({ type: 'BUTTONS', buttons: validButtons });
            }
        }

        return components;
    };

    // Submit
    const handleSubmit = async () => {
        setError('');
        setSuccess('');

        // Validate name
        const nameError = validateName(name);
        if (nameError) { setError(nameError); return; }

        if (templateType === 'carousel') {
            // Carousel validations
            if (!bodyText.trim()) { setError('Bubble text (body) is required for carousel templates'); return; }
            if (carouselCards.length < 2) { setError('Carousel requires at least 2 cards'); return; }
            for (let i = 0; i < carouselCards.length; i++) {
                const card = carouselCards[i];
                if (!card.headerMediaFile) {
                    setError(`Card ${i + 1}: Header image/video is required`);
                    return;
                }
                if (!card.bodyText.trim()) {
                    setError(`Card ${i + 1}: Body text is required`);
                    return;
                }
                for (const btn of card.buttons) {
                    if (!btn.text.trim()) { setError(`Card ${i + 1}: All buttons must have text`); return; }
                    if (btn.type === 'URL' && !btn.url) { setError(`Card ${i + 1}: URL buttons require a URL`); return; }
                }
            }
        } else {
            // Standard validations
            if (!bodyText.trim()) { setError('Body text is required'); return; }
            if (bodyText.trim().startsWith('{{') || bodyText.trim().endsWith('}}')) {
                setError("Variables can't be at the start or end of the template.");
                return;
            }
            if ((headerFormat === 'IMAGE' || headerFormat === 'VIDEO' || headerFormat === 'DOCUMENT') && !headerMediaFile) {
                setError(`Please select a ${headerFormat.toLowerCase()} file for the header`);
                return;
            }

            // Validate samples
            const bodyVars = Array.from(new Set(bodyText.match(/\{\{\d+\}\}/g) || []));
            for (const v of bodyVars) {
                if (!variableSamples[v]) {
                    setError(`Sample is required for variable ${v}`);
                    return;
                }
            }

            // Validate buttons
            for (const btn of buttons) {
                if (!btn.text.trim()) { setError('All buttons must have text'); return; }
                if (btn.type === 'URL' && !btn.url) { setError('URL buttons require a URL'); return; }
                if (btn.type === 'PHONE_NUMBER' && !btn.phone_number) { setError('Phone buttons require a number'); return; }
            }
        }

        setSubmitting(true);

        try {
            const components = buildComponents();

            // Build card media files map for carousel
            const cardMediaFiles: Record<string, File> = {};
            if (templateType === 'carousel') {
                carouselCards.forEach((card, idx) => {
                    if (card.headerMediaFile) {
                        cardMediaFiles[`card_${idx}_media`] = card.headerMediaFile;
                    }
                });
            }

            const result = await templatesService.createMetaTemplate({
                name,
                language,
                category,
                components,
                header_media: templateType === 'standard' ? (headerMediaFile || undefined) : undefined,
                card_media_files: templateType === 'carousel' ? cardMediaFiles : undefined,
            });

            if (result.success) {
                setSuccess(`Template "${name}" created successfully! Status: ${result.status || 'PENDING'}`);
                setStep('result');
            } else {
                const errorMsg = result.validation_errors
                    ? result.validation_errors.map(e => `${e.field}: ${e.error}`).join('. ')
                    : result.error || 'Failed to create template';
                setError(errorMsg);
            }
        } catch (err: any) {
            const errMsg = err.response?.data?.error || err.response?.data?.detail || err.message || 'Failed to create template';
            setError(typeof errMsg === 'string' ? errMsg : JSON.stringify(errMsg));
        } finally {
            setSubmitting(false);
        }
    };

    // Count variables in text
    const countVariables = (text: string): number => {
        const matches = text.match(/\{\{[^}]+\}\}/g);
        return matches ? matches.length : 0;
    };

    // Apply formatting to body text
    const applyFormatting = (formatChar: string) => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = bodyText.substring(start, end);

        let newText;
        let newCursorPos;

        if (selectedText) {
            newText = bodyText.substring(0, start) + formatChar + selectedText + formatChar + bodyText.substring(end);
            newCursorPos = end + 2;
        } else {
            newText = bodyText.substring(0, start) + formatChar + formatChar + bodyText.substring(end);
            newCursorPos = start + 1;
        }

        setBodyText(newText);

        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(newCursorPos, newCursorPos);
        }, 0);
    };

    return (
        <div className="w-full bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col animate-in fade-in duration-300 max-h-[calc(100vh-8rem)] overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#0059CF]/10 rounded-xl flex items-center justify-center border border-[#0059CF]/20">
                        <Plus size={18} className="text-[#0059CF]" />
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold text-[#0F172A]">Create Template</h2>
                        <p className="text-xs text-gray-400">
                            Configure your WhatsApp message template
                        </p>
                    </div>
                </div>
                <button onClick={onCancel} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition">
                    <X size={20} />
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-[6fr_4fr] xl:grid-cols-[6fr_4fr] 2xl:grid-cols-[7fr_3fr] overflow-hidden">
                {/* Left side Form */}
                <div className="col-span-1 p-6 space-y-5 overflow-y-auto min-h-0">
                    {/* Error */}
                    {error && (
                        <div className="p-3 bg-red-50 border border-red-100 rounded-xl flex items-start gap-2.5 animate-in fade-in duration-200">
                            <AlertTriangle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
                            <p className="text-sm text-red-600">{error}</p>
                            <button onClick={() => setError('')} className="ml-auto p-1 text-red-400 hover:text-red-600">
                                <X size={14} />
                            </button>
                        </div>
                    )}

                    {/* Success Result */}
                    {step === 'result' && success && (
                        <div className="py-12 flex flex-col items-center gap-4">
                            <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center border-2 border-green-200">
                                <CheckCircle2 size={32} className="text-green-500" />
                            </div>
                            <div className="text-center">
                                <p className="text-lg font-semibold text-[#0F172A]">Template Submitted!</p>
                                <p className="text-sm text-gray-500 mt-1 max-w-md">{success}</p>
                                <p className="text-xs text-gray-400 mt-2">
                                    Meta typically reviews templates within 24 hours.
                                </p>
                            </div>
                            <button
                                onClick={() => { onCreated(); onCancel(); }}
                                className="mt-4 px-6 py-2.5 bg-[#0059CF] text-white rounded-xl text-sm font-medium hover:bg-[#004ab3] transition"
                            >
                                Done
                            </button>
                        </div>
                    )}

                    {/* Form */}
                    {step === 'form' && (
                        <>
                            {/* Name + Language Row */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                                        Template Name <span className="text-red-400">*</span>
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={name}
                                            onChange={(e) => setName(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))}
                                            placeholder="e.g. welcome_message"
                                            className={`w-full px-3.5 py-2.5 pr-10 text-sm border rounded-xl focus:outline-none transition placeholder:text-gray-300 font-mono ${nameAvailable === true
                                                ? 'border-green-400 focus:border-green-500 focus:ring-1 focus:ring-green-200'
                                                : nameAvailable === false
                                                    ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-200'
                                                    : 'border-gray-200 focus:border-[#0059CF] focus:ring-1 focus:ring-[#0059CF]/20'
                                                }`}
                                        />
                                        {/* Status indicator */}
                                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                            {checkingName && (
                                                <Loader2 size={16} className="animate-spin text-gray-400" />
                                            )}
                                            {!checkingName && nameAvailable === true && (
                                                <CheckCircle2 size={16} className="text-green-500" />
                                            )}
                                            {!checkingName && nameAvailable === false && (
                                                <X size={16} className="text-red-500" />
                                            )}
                                        </div>
                                    </div>
                                    <p className={`text-[11px] mt-1 ${nameAvailable === true
                                        ? 'text-green-500'
                                        : nameAvailable === false
                                            ? 'text-red-500'
                                            : 'text-gray-400'
                                        }`}>
                                        {nameAvailable === true
                                            ? 'Template name is available ✓'
                                            : nameAvailable === false
                                                ? 'Template name is already in use'
                                                : 'Lowercase, numbers, underscores only'
                                        }
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                                        Language
                                    </label>
                                    <select
                                        value={language}
                                        onChange={(e) => setLanguage(e.target.value)}
                                        className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-[#0059CF] focus:ring-1 focus:ring-[#0059CF]/20 transition bg-white appearance-none cursor-pointer"
                                    >
                                        {LANGUAGES.map(l => (
                                            <option key={l.code} value={l.code}>{l.label}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Template Type Toggle */}
                            <div>
                                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                                    Template Type
                                </label>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setTemplateType('standard')}
                                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition ${templateType === 'standard'
                                            ? 'bg-[#0059CF]/10 border-[#0059CF] text-[#0059CF]'
                                            : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                                            }`}
                                    >
                                        <FileText size={16} />
                                        Standard
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setTemplateType('carousel')}
                                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition ${templateType === 'carousel'
                                            ? 'bg-[#0059CF]/10 border-[#0059CF] text-[#0059CF]'
                                            : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                                            }`}
                                    >
                                        <LayoutGrid size={16} />
                                        Carousel
                                    </button>
                                </div>
                                {templateType === 'carousel' && (
                                    <p className="text-[11px] text-amber-600 mt-1.5 bg-amber-50 px-2 py-1 rounded-lg">
                                        Carousel templates require 2–10 cards, each with a header image/video, body text, and optional buttons.
                                    </p>
                                )}
                            </div>

                            {/* ========== STANDARD TEMPLATE FORM ========== */}
                            {templateType === 'standard' && (
                                <>
                                    <div>
                                        <div className="grid grid-cols-2 gap-4 mb-3">
                                            <div>
                                                <label className="block text-[11px] font-medium text-gray-400 mb-1.5">Type of variable options (optional)</label>
                                                <div className="relative">
                                                    <select
                                                        value={variableType}
                                                        onChange={(e) => setVariableType(e.target.value as 'text' | 'number')}
                                                        className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-[#0059CF] bg-white appearance-none pr-10"
                                                    >
                                                        <option value="" disabled>Select variable type...</option>
                                                        <option value="text">Text</option>
                                                        <option value="number">Number</option>
                                                    </select>
                                                    <ChevronDown size={16} className="absolute right-3 top-3 text-gray-400 pointer-events-none" />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-[11px] font-medium text-gray-400 mb-1.5">Media sample options (optional)</label>
                                                <div className="relative">
                                                    <select
                                                        value={['IMAGE', 'VIDEO', 'DOCUMENT', 'LOCATION', 'NONE'].includes(headerFormat) && headerFormat !== 'TEXT' ? headerFormat : 'NONE'}
                                                        onChange={(e) => {
                                                            const val = e.target.value as HeaderFormat;
                                                            setHeaderFormat(val);
                                                            if (val !== 'IMAGE' && val !== 'VIDEO' && val !== 'DOCUMENT') {
                                                                setHeaderMediaFile(null);
                                                                setHeaderMediaPreview('');
                                                            }
                                                            setHeaderText('');
                                                        }}
                                                        className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-[#0059CF] bg-white appearance-none pr-10"
                                                    >
                                                        <option value="NONE">None</option>
                                                        <option value="IMAGE">Image</option>
                                                        <option value="VIDEO">Videos</option>
                                                        <option value="DOCUMENT">Document</option>
                                                        <option value="LOCATION" disabled>Location</option>
                                                    </select>
                                                    <ChevronDown size={16} className="absolute right-3 top-3 text-gray-400 pointer-events-none" />
                                                </div>
                                            </div>
                                        </div>
                                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 mt-4">
                                            Header (Optional)
                                        </label>

                                        {/* Header Media Upload (Shows before text input) */}
                                        {['IMAGE', 'VIDEO', 'DOCUMENT'].includes(headerFormat) && (
                                            <div className="mb-3">
                                                <input
                                                    ref={fileInputRef}
                                                    type="file"
                                                    accept={headerFormat === 'IMAGE' ? 'image/jpeg,image/png,image/webp' : headerFormat === 'VIDEO' ? 'video/mp4,video/3gpp' : 'application/pdf'}
                                                    onChange={handleMediaSelect}
                                                    className="hidden"
                                                />
                                                {headerMediaFile ? (
                                                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
                                                        {headerMediaPreview ? (
                                                            <img src={headerMediaPreview} alt="Preview" className="w-16 h-16 object-cover rounded-lg" />
                                                        ) : (
                                                            <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                                                                {headerFormat === 'DOCUMENT' ? <FileText size={20} className="text-gray-400" /> : <Video size={20} className="text-gray-400" />}
                                                            </div>
                                                        )}
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-sm font-medium text-[#0F172A] truncate">{headerMediaFile.name}</p>
                                                            <p className="text-xs text-gray-400">{(headerMediaFile.size / 1024).toFixed(0)} KB</p>
                                                        </div>
                                                        <button
                                                            onClick={() => { setHeaderMediaFile(null); setHeaderMediaPreview(''); }}
                                                            className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => fileInputRef.current?.click()}
                                                        className="w-full py-8 border-2 border-dashed border-gray-200 rounded-xl hover:border-[#0059CF]/40 hover:bg-[#0059CF]/5 transition flex flex-col items-center gap-2 cursor-pointer group"
                                                    >
                                                        <Upload size={24} className="text-gray-300 group-hover:text-[#0059CF]" />
                                                        <span className="text-sm text-gray-400 group-hover:text-[#0059CF]">
                                                            Click to upload {headerFormat.toLowerCase()}
                                                        </span>
                                                        <span className="text-[11px] text-gray-300">
                                                            {headerFormat === 'IMAGE' ? 'JPEG, PNG, WebP • Max 5MB' : headerFormat === 'VIDEO' ? 'MP4, 3GPP • Max 16MB' : 'PDF • Max 5MB'}
                                                        </span>
                                                    </button>
                                                )}
                                            </div>
                                        )}

                                        {/* Header Text Input (Always shown now) */}
                                        <input
                                            type="text"
                                            value={headerText}
                                            onChange={(e) => {
                                                setHeaderText(e.target.value);
                                                // Auto-switch to TEXT format if they start typing and no media was chosen
                                                if (e.target.value && headerFormat === 'NONE') {
                                                    setHeaderFormat('TEXT');
                                                } else if (!e.target.value && headerFormat === 'TEXT') {
                                                    setHeaderFormat('NONE');
                                                }
                                            }}
                                            placeholder="Enter header text (will override media if format stays TEXT)"
                                            maxLength={60}
                                            className="w-full px-3.5 py-2.5 text-[13px] border border-gray-200 rounded-xl focus:outline-none focus:border-[#0059CF] focus:ring-1 focus:ring-[#0059CF]/20 transition"
                                        />
                                    </div>

                                    {/* Body */}
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                                            Description (Message Body) <span className="text-red-400">*</span>
                                        </label>
                                        <div className="border border-gray-200 rounded-xl overflow-hidden focus-within:border-[#0059CF] focus-within:ring-1 focus-within:ring-[#0059CF]/20 bg-white">
                                            <textarea
                                                ref={textareaRef}
                                                value={bodyText}
                                                onChange={(e) => setBodyText(e.target.value)}
                                                placeholder="Enter message body... Use {{1}}, {{2}} for variables"
                                                rows={4}
                                                maxLength={1024}
                                                className="w-full px-3.5 py-2.5 text-sm border-0 focus:outline-none focus:ring-0 resize-none m-0"
                                            />
                                            <div className="flex items-center justify-between px-3 py-2 bg-gray-50/50 border-t border-gray-200">
                                                <div className="flex items-center gap-1">
                                                    <button type="button" onClick={() => applyFormatting('*')} className="p-1.5 text-gray-400 hover:text-gray-600 transition font-bold font-serif" title="Bold">B</button>
                                                    <button type="button" onClick={() => applyFormatting('_')} className="p-1.5 text-gray-400 hover:text-gray-600 transition italic font-serif" title="Italic">I</button>
                                                    <button type="button" onClick={() => applyFormatting('~')} className="p-1.5 text-gray-400 hover:text-gray-600 transition line-through font-serif" title="Strikethrough">S</button>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className="text-[11px] text-gray-400">{bodyText.length}/1024</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => setBodyText(prev => prev + (prev.length > 0 && !prev.endsWith(' ') && !prev.endsWith('\n') ? ' ' : '') + `{{${countVariables(prev) + 1}}}`)}
                                                        className="flex items-center gap-1 px-2 py-1 bg-white border border-gray-200 rounded-lg text-[11px] font-medium text-[#0F172A] hover:bg-gray-50 transition shadow-sm"
                                                    >
                                                        <Plus size={10} /> Add variable
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                        {bodyText.trim().startsWith('{{') || bodyText.trim().endsWith('}}') ? (
                                            <p className="text-[11px] text-red-500 font-medium mt-1">
                                                This template has too many variables for its length. Reduce the number of variables or increase the message length. Variables can't be at the start or end of the template.
                                            </p>
                                        ) : countVariables(bodyText) > 0 ? (
                                            <p className="text-[11px] text-amber-500 font-medium mt-1">
                                                {countVariables(bodyText)} variable(s) detected
                                            </p>
                                        ) : null}

                                        {/* Variable Samples */}
                                        {countVariables(bodyText) > 0 && (
                                            <div className="mt-4 p-4 bg-gray-50/50 border border-gray-200 rounded-xl">
                                                <h3 className="text-sm font-semibold text-[#0F172A] mb-1">Variable samples</h3>
                                                <p className="text-[11px] text-gray-500 mb-3 leading-relaxed">Include samples of all variables in your message to help Meta review your template. Remember not to include any customer information to protect your customer's privacy.</p>
                                                <h4 className="text-xs font-semibold text-[#0F172A] mb-2">Body</h4>
                                                <div className="space-y-3">
                                                    {Array.from(new Set(bodyText.match(/\{\{\d+\}\}/g) || [])).map((variable) => (
                                                        <div key={variable} className="flex gap-3">
                                                            <div className="w-20 px-3 py-2 bg-gray-100 border border-gray-200 rounded-lg text-[13px] text-gray-500 font-medium flex items-center justify-center">
                                                                {variable}
                                                            </div>
                                                            <div className="flex-1 relative">
                                                                <input
                                                                    required
                                                                    type={variableType === 'number' ? 'number' : 'text'}
                                                                    placeholder={`Enter content for ${variable}`}
                                                                    value={variableSamples[variable] || ''}
                                                                    onChange={(e) => setVariableSamples(prev => ({ ...prev, [variable]: e.target.value }))}
                                                                    className={`w-full px-3 py-2 text-[13px] border rounded-lg focus:outline-none transition ${!variableSamples[variable]
                                                                        ? 'border-red-400 focus:border-red-500 bg-white'
                                                                        : 'border-gray-200 focus:border-[#0059CF] bg-white'
                                                                        }`}
                                                                />
                                                                {!variableSamples[variable] && (
                                                                    <>
                                                                        <span className="absolute right-3 top-2.5 text-red-500">
                                                                            <X size={16} />
                                                                        </span>
                                                                        <p className="text-[10px] text-red-500 mt-1 font-medium">Add sample text</p>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Footer */}
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                                            Footer Text (Optional)
                                        </label>
                                        <input
                                            type="text"
                                            value={footerText}
                                            onChange={(e) => setFooterText(e.target.value)}
                                            placeholder="e.g. Reply STOP to opt out"
                                            maxLength={60}
                                            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-[#0059CF] focus:ring-1 focus:ring-[#0059CF]/20 transition"
                                        />
                                    </div>

                                    {/* Buttons */}
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                                Buttons (Optional)
                                            </label>
                                            {buttons.length < 3 && (
                                                <div className="relative">
                                                    <select
                                                        onChange={(e) => {
                                                            if (e.target.value === 'URL') {
                                                                addButton('URL');
                                                            }
                                                            e.target.value = '';
                                                        }}
                                                        defaultValue=""
                                                        className="w-full px-3 py-1.5 text-xs border border-[#0059CF] text-[#0059CF] rounded-lg focus:outline-none bg-blue-50 font-medium appearance-none pr-8 cursor-pointer"
                                                    >
                                                        <option value="" disabled>+ Add Button</option>
                                                        <option value="CUSTOM" disabled>Custom (disabled)</option>
                                                        <option value="URL">Visit website</option>
                                                        <option value="WHATSAPP" disabled>Call on WhatsApp</option>
                                                        <option value="PHONE" disabled>Call Phone Number</option>
                                                        <option value="FLOW" disabled>Complete flow</option>
                                                        <option value="OFFER" disabled>Copy offer code</option>
                                                    </select>
                                                    <ChevronDown size={14} className="absolute right-2 top-2 text-[#0059CF] pointer-events-none" />
                                                </div>
                                            )}
                                        </div>
                                        {buttons.length > 0 && (
                                            <div className="space-y-3">
                                                {buttons.map((btn, idx) => (
                                                    <div
                                                        key={idx}
                                                        draggable
                                                        onDragStart={(e) => handleDragStart(e, idx)}
                                                        onDragOver={(e) => handleDragOver(e, idx)}
                                                        onDragEnd={handleDragEnd}
                                                        className={`p-3 bg-gray-50 rounded-xl border ${draggedBtnIdx === idx ? 'border-[#0059CF] opacity-50' : 'border-gray-200'} cursor-move flex gap-3 items-start transition-all`}
                                                    >
                                                        <div className="mt-8 text-gray-300"><GripVertical size={16} /></div>
                                                        <div className="flex-1">
                                                            <div className="grid grid-cols-4 gap-3 items-end">
                                                                <div className="col-span-1">
                                                                    <label className="block text-[11px] font-medium text-gray-500 mb-1">Type of action</label>
                                                                    <div className="relative">
                                                                        <select disabled className="w-full px-2.5 py-1.5 text-xs text-gray-500 border border-gray-200 rounded-lg bg-gray-100 appearance-none pointer-events-none">
                                                                            <option>Visit website</option>
                                                                        </select>
                                                                        <ChevronDown size={14} className="absolute right-2 top-2 text-gray-400 pointer-events-none" />
                                                                    </div>
                                                                </div>
                                                                <div className="col-span-1">
                                                                    <label className="block text-[11px] font-medium text-gray-500 mb-1">Button text</label>
                                                                    <div className="relative">
                                                                        <input
                                                                            type="text"
                                                                            value={btn.text}
                                                                            onChange={(e) => updateButton(idx, 'text', e.target.value)}
                                                                            placeholder="Visit website"
                                                                            maxLength={25}
                                                                            className="w-full px-2.5 py-1.5 pr-8 text-[11px] border border-gray-200 rounded-lg focus:outline-none focus:border-[#0059CF]"
                                                                        />
                                                                        <span className="absolute right-2 top-[7px] text-[9px] text-gray-400">{btn.text.length}/25</span>
                                                                    </div>
                                                                </div>
                                                                <div className="col-span-1">
                                                                    <label className="block text-[11px] font-medium text-gray-500 mb-1">URL type</label>
                                                                    <div className="relative">
                                                                        <select className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg bg-white appearance-none focus:outline-none focus:border-[#0059CF] cursor-pointer">
                                                                            <option value="STATIC">Static</option>
                                                                            <option value="DYNAMIC" disabled>Dynamic</option>
                                                                        </select>
                                                                        <ChevronDown size={14} className="absolute right-2 top-2 text-gray-400 pointer-events-none" />
                                                                    </div>
                                                                </div>
                                                                <div className="col-span-1">
                                                                    <div className="flex items-center justify-between mb-1">
                                                                        <label className="block text-[11px] font-medium text-gray-500">Website URL</label>
                                                                        <span className="text-[10px] text-gray-400">{(btn.url || '').length}/2000</span>
                                                                    </div>
                                                                    <div className="flex gap-2">
                                                                        <input
                                                                            type="url"
                                                                            value={btn.url || ''}
                                                                            onChange={(e) => updateButton(idx, 'url', e.target.value)}
                                                                            placeholder="https://www.example.com"
                                                                            maxLength={2000}
                                                                            className="flex-1 min-w-0 px-2.5 py-1.5 text-[11px] border border-gray-200 rounded-lg focus:outline-none focus:border-[#0059CF]"
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <button
                                                            onClick={() => removeButton(idx)}
                                                            className="mt-8 p-1 text-gray-400 hover:text-red-600 transition ml-1"
                                                        >
                                                            <X size={16} />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* Empty bottom space previously for inline preview */}
                                </>
                            )}

                            {/* ========== CAROUSEL TEMPLATE FORM ========== */}
                            {templateType === 'carousel' && (
                                <>
                                    {/* Bubble Text (top-level body for carousel) */}
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                                            Bubble Text (Message Body) <span className="text-red-400">*</span>
                                        </label>
                                        <textarea
                                            value={bodyText}
                                            onChange={(e) => setBodyText(e.target.value)}
                                            placeholder="Enter the main message text that appears above the carousel cards..."
                                            rows={3}
                                            maxLength={1024}
                                            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-[#0059CF] focus:ring-1 focus:ring-[#0059CF]/20 transition resize-none"
                                        />
                                        <p className="text-[11px] text-gray-400 mt-1">{bodyText.length}/1024</p>
                                    </div>

                                    {/* Carousel Cards */}
                                    <div>
                                        <div className="flex items-center justify-between mb-3">
                                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                                Carousel Cards ({carouselCards.length}/10)
                                            </label>
                                            {carouselCards.length < 10 && (
                                                <button
                                                    type="button"
                                                    onClick={addCarouselCard}
                                                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#0059CF] bg-[#0059CF]/5 border border-[#0059CF]/20 rounded-lg hover:bg-[#0059CF]/10 transition"
                                                >
                                                    <Plus size={12} /> Add Card
                                                </button>
                                            )}
                                        </div>

                                        {/* Card Tabs */}
                                        <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
                                            {carouselCards.map((_, idx) => (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => setActiveCardIndex(idx)}
                                                    className={`relative flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition ${activeCardIndex === idx
                                                        ? 'bg-[#0059CF] text-white shadow-sm'
                                                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                                                        }`}
                                                >
                                                    Card {idx + 1}
                                                    {carouselCards[idx].headerMediaPreview && (
                                                        <CheckCircle2 size={10} className={activeCardIndex === idx ? 'text-green-200' : 'text-green-500'} />
                                                    )}
                                                    {carouselCards.length > 2 && (
                                                        <span
                                                            onClick={(e) => { e.stopPropagation(); removeCarouselCard(idx); }}
                                                            className={`ml-1 p-0.5 rounded-full hover:bg-red-400/20 ${activeCardIndex === idx ? 'text-white/70 hover:text-white' : 'text-gray-400 hover:text-red-500'
                                                                }`}
                                                        >
                                                            <X size={10} />
                                                        </span>
                                                    )}
                                                </button>
                                            ))}
                                        </div>

                                        {/* Active Card Editor */}
                                        {carouselCards.map((card, idx) => (
                                            idx === activeCardIndex && (
                                                <div key={idx} className="space-y-4 p-4 bg-gray-50/50 border border-gray-200 rounded-xl">
                                                    {/* Card Header Media */}
                                                    <div>
                                                        <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                                                            Card {idx + 1} — Header Image/Video <span className="text-red-400">*</span>
                                                        </label>
                                                        <input
                                                            ref={(el) => { cardFileInputRefs.current[idx] = el; }}
                                                            type="file"
                                                            accept="image/jpeg,image/png,image/webp,video/mp4,video/3gpp"
                                                            onChange={(e) => {
                                                                const file = e.target.files?.[0];
                                                                if (file) handleCardMediaSelect(idx, file);
                                                            }}
                                                            className="hidden"
                                                        />
                                                        {card.headerMediaFile ? (
                                                            <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200">
                                                                {card.headerMediaPreview ? (
                                                                    <img src={card.headerMediaPreview} alt={`Card ${idx + 1}`} className="w-16 h-16 object-cover rounded-lg" />
                                                                ) : (
                                                                    <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                                                                        <Video size={20} className="text-gray-400" />
                                                                    </div>
                                                                )}
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="text-sm font-medium text-[#0F172A] truncate">{card.headerMediaFile.name}</p>
                                                                    <p className="text-xs text-gray-400">{(card.headerMediaFile.size / 1024).toFixed(0)} KB</p>
                                                                </div>
                                                                <button
                                                                    onClick={() => updateCarouselCard(idx, 'headerMediaFile', null)}
                                                                    className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                                                >
                                                                    <Trash2 size={16} />
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() => cardFileInputRefs.current[idx]?.click()}
                                                                className="w-full py-6 border-2 border-dashed border-gray-200 rounded-xl hover:border-[#0059CF]/40 hover:bg-[#0059CF]/5 transition flex flex-col items-center gap-2 cursor-pointer group"
                                                            >
                                                                <Upload size={20} className="text-gray-300 group-hover:text-[#0059CF]" />
                                                                <span className="text-xs text-gray-400 group-hover:text-[#0059CF]">Upload image or video</span>
                                                                <span className="text-[10px] text-gray-300">JPEG, PNG, WebP, MP4 • Max 5MB (image) / 16MB (video)</span>
                                                            </button>
                                                        )}
                                                    </div>

                                                    {/* Card Body Text */}
                                                    <div>
                                                        <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                                                            Card {idx + 1} — Body Text <span className="text-red-400">*</span>
                                                        </label>
                                                        <textarea
                                                            value={card.bodyText}
                                                            onChange={(e) => updateCarouselCard(idx, 'bodyText', e.target.value)}
                                                            placeholder={`Enter body text for card ${idx + 1}...`}
                                                            rows={2}
                                                            maxLength={160}
                                                            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-[#0059CF] focus:ring-1 focus:ring-[#0059CF]/20 transition resize-none"
                                                        />
                                                        <p className="text-[11px] text-gray-400 mt-0.5">{card.bodyText.length}/160</p>
                                                    </div>

                                                    {/* Card Buttons */}
                                                    <div>
                                                        <div className="flex items-center justify-between mb-1.5">
                                                            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
                                                                Card {idx + 1} — Buttons ({card.buttons.length}/2)
                                                            </label>
                                                            {card.buttons.length < 2 && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => addCardButton(idx)}
                                                                    className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-[#0059CF] bg-[#0059CF]/5 border border-[#0059CF]/20 rounded-md hover:bg-[#0059CF]/10 transition"
                                                                >
                                                                    <Plus size={10} /> Add Button
                                                                </button>
                                                            )}
                                                        </div>
                                                        {card.buttons.map((btn, btnIdx) => (
                                                            <div key={btnIdx} className="flex gap-2 items-start mb-2">
                                                                <div className="flex-1 grid grid-cols-3 gap-2">
                                                                    <input
                                                                        type="text"
                                                                        value={btn.text}
                                                                        onChange={(e) => updateCardButton(idx, btnIdx, 'text', e.target.value)}
                                                                        placeholder="Button text"
                                                                        maxLength={25}
                                                                        className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-[#0059CF]"
                                                                    />
                                                                    <select
                                                                        value={btn.type}
                                                                        onChange={(e) => updateCardButton(idx, btnIdx, 'type', e.target.value)}
                                                                        className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-[#0059CF] appearance-none"
                                                                    >
                                                                        <option value="URL">Visit Website</option>
                                                                        <option value="QUICK_REPLY">Quick Reply</option>
                                                                    </select>
                                                                    {btn.type === 'URL' && (
                                                                        <input
                                                                            type="url"
                                                                            value={btn.url || ''}
                                                                            onChange={(e) => updateCardButton(idx, btnIdx, 'url', e.target.value)}
                                                                            placeholder="https://..."
                                                                            className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-[#0059CF]"
                                                                        />
                                                                    )}
                                                                </div>
                                                                <button
                                                                    onClick={() => removeCardButton(idx, btnIdx)}
                                                                    className="p-1 text-gray-400 hover:text-red-500 transition mt-1"
                                                                >
                                                                    <X size={14} />
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )
                                        ))}
                                    </div>
                                </>
                            )}

                            {/* Empty bottom space */}
                        </>
                    )}

                    {/* Footer Actions moved here: under the form on the left column */}
                    {step === 'form' && (
                        <div className="pt-4 mt-2 border-t border-gray-100">
                            <div className="flex items-center justify-between">
                                <button
                                    onClick={onCancel}
                                    className="px-5 py-2.5 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition shadow-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSubmit}
                                    disabled={submitting || !name || !bodyText.trim() || (templateType === 'carousel' && carouselCards.some(c => !c.headerMediaFile || !c.bodyText.trim()))}
                                    className="flex items-center gap-2 px-6 py-2.5 bg-[#0059CF] text-white rounded-xl text-sm font-medium hover:bg-[#004ab3] transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            Submitting...
                                        </>
                                    ) : (
                                        <>
                                            Submit Template
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Side Preview Column — Realistic Device */}
                {step === 'form' && (
                    <div className="hidden lg:flex col-span-1 p-4 border-l border-gray-100 bg-gray-50/30 flex-col overflow-y-auto overflow-x-hidden">
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3 shrink-0">
                            Message Preview
                        </label>

                        <PhoneMockup
                            businessName={user?.tenant_name || user?.agency_name || 'Business Name'}
                            profilePictureUrl={businessProfile?.profile_picture_url}
                        >
                                                <div className="flex justify-start pl-1 mt-0.5">
                                                    <div className="relative bg-white rounded-[7px] rounded-tl-none shadow-sm max-w-[84%]">
                                                        <svg viewBox="0 0 8 13" width="8" height="13" className="absolute top-0 -left-[8px] text-white">
                                                            <path fill="currentColor" d="M0 0 L8 0 L8 13 Z" />
                                                        </svg>

                                                        {/* ===== STANDARD PREVIEW ===== */}
                                                        {templateType === 'standard' && (
                                                            <>
                                                                <div className="relative pb-5">
                                                                    {/* Header Preview */}
                                                                    {headerFormat === 'TEXT' && headerText && (
                                                                        <div className="px-[8px] pt-[5px] text-[13px] font-bold text-[#111B21] leading-[17px]">{headerText}</div>
                                                                    )}
                                                                    {headerFormat === 'IMAGE' && headerMediaPreview && (
                                                                        <img src={headerMediaPreview} alt="Header" className="w-full h-auto rounded-tr-[7px]" />
                                                                    )}
                                                                    {headerFormat === 'IMAGE' && !headerMediaPreview && (
                                                                        <div className="w-full h-[100px] bg-gray-100 rounded-tr-[7px] flex items-center justify-center">
                                                                            <Image size={20} className="text-gray-300" />
                                                                        </div>
                                                                    )}
                                                                    {headerFormat === 'VIDEO' && (
                                                                        <div className="w-full h-[100px] bg-gray-200 rounded-tr-[7px] flex items-center justify-center">
                                                                            <Video size={20} className="text-gray-400" />
                                                                        </div>
                                                                    )}

                                                                    {/* Body Preview */}
                                                                    <div className="px-[8px] py-[4px] text-[13px] text-[#111B21] leading-[17px] whitespace-pre-wrap break-words">
                                                                        {(() => {
                                                                            const textToRender = bodyText || ' ';
                                                                            const parts = textToRender.split(/(\{\{\d+\}\})/g);
                                                                            return parts.map((part, i) => {
                                                                                if (part.match(/\{\{\d+\}\}/)) {
                                                                                    const val = variableSamples[part] || part;
                                                                                    return <span key={i} className={variableSamples[part] ? '' : 'text-gray-400'}>{val}</span>;
                                                                                }
                                                                                const lines = part.split('\n');
                                                                                return lines.map((line, lineIndex) => {
                                                                                    const segments = line.split(/(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~)/g);
                                                                                    return (
                                                                                        <span key={`${i}-${lineIndex}`}>
                                                                                            {segments.map((segment, segIndex) => {
                                                                                                if (segment.startsWith('*') && segment.endsWith('*')) {
                                                                                                    return <strong key={segIndex}>{segment.slice(1, -1)}</strong>;
                                                                                                }
                                                                                                if (segment.startsWith('_') && segment.endsWith('_')) {
                                                                                                    return <em key={segIndex}>{segment.slice(1, -1)}</em>;
                                                                                                }
                                                                                                if (segment.startsWith('~') && segment.endsWith('~')) {
                                                                                                    return <del key={segIndex}>{segment.slice(1, -1)}</del>;
                                                                                                }
                                                                                                return <span key={segIndex}>{segment}</span>;
                                                                                            })}
                                                                                            {lineIndex < lines.length - 1 && <br />}
                                                                                        </span>
                                                                                    );
                                                                                });
                                                                            });
                                                                        })()}
                                                                    </div>

                                                                    {/* Footer Preview */}
                                                                    {footerText && (
                                                                        <div className="px-[8px] text-[11px] text-[#8696A0] mt-0.5 leading-[14px]">{footerText}</div>
                                                                    )}

                                                                    {/* Timestamp */}
                                                                    <div className="text-[#8696A0] text-[10px] absolute bottom-[3px] right-[6px]">00:42</div>
                                                                </div>

                                                                {/* Buttons Preview */}
                                                                {buttons.filter(b => b.text).length > 0 && (
                                                                    <div className="border-t border-gray-200">
                                                                        {buttons.filter(b => b.text).map((btn, idx) => (
                                                                            <div key={idx} className="text-center py-[7px] text-[#00A884] font-medium text-[12px] border-b border-gray-100 last:border-b-0 flex items-center justify-center gap-1">
                                                                                {btn.type === 'URL' && <Globe size={11} className="opacity-70" />}
                                                                                {btn.text}
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </>
                                                        )}

                                                        {/* ===== CAROUSEL PREVIEW ===== */}
                                                        {templateType === 'carousel' && (
                                                            <div className="relative pb-5">
                                                                <div className="px-[8px] py-[4px] text-[13px] text-[#111B21] leading-[17px] whitespace-pre-wrap break-words">
                                                                    {bodyText || <span className="text-gray-400">Bubble text will appear here...</span>}
                                                                </div>
                                                                <div className="text-[#8696A0] text-[10px] absolute bottom-[3px] right-[6px]">00:42</div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Carousel Cards Preview (below bubble) */}
                                                {templateType === 'carousel' && carouselCards.length > 0 && (
                                                    <div className="mt-1 pl-1">
                                                        <div className="flex gap-1.5 overflow-x-auto pb-1 snap-x snap-mandatory" style={{ scrollbarWidth: 'none' }}>
                                                            {carouselCards.map((card, idx) => (
                                                                <div
                                                                    key={idx}
                                                                    className={`flex-shrink-0 bg-white rounded-[7px] shadow-sm overflow-hidden snap-start transition-all ${activeCardIndex === idx ? 'ring-2 ring-[#0059CF]/30' : ''}`}
                                                                    style={{ width: '190px' }}
                                                                    onClick={() => setActiveCardIndex(idx)}
                                                                >
                                                                    {card.headerMediaPreview ? (
                                                                        <img src={card.headerMediaPreview} alt={`Card ${idx + 1}`} className="w-full h-[100px] object-cover" />
                                                                    ) : (
                                                                        <div className="w-full h-[100px] bg-gray-100 flex items-center justify-center">
                                                                            <div className="flex flex-col items-center gap-1">
                                                                                <Image size={16} className="text-gray-300" />
                                                                                <span className="text-[9px] text-gray-300">Card {idx + 1}</span>
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                    <div className="px-[7px] py-[5px] text-[11.5px] text-[#111B21] leading-[15px] whitespace-pre-wrap break-words min-h-[24px]">
                                                                        {card.bodyText || <span className="text-gray-400 text-[10px]">Card {idx + 1} body...</span>}
                                                                    </div>
                                                                    {card.buttons.filter(b => b.text).length > 0 && (
                                                                        <div className="border-t border-gray-100">
                                                                            {card.buttons.filter(b => b.text).map((btn, btnIdx) => (
                                                                                <div key={btnIdx} className="text-center py-[6px] text-[11px] text-[#00A884] font-medium flex items-center justify-center gap-1">
                                                                                    {btn.type === 'URL' && <Globe size={9} className="opacity-70" />}
                                                                                    {btn.text}
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                        </PhoneMockup>
                    </div>
                )}
            </div>
        </div>
    );
}
