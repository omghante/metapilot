export type HeaderMediaType = 'none' | 'image' | 'video' | 'both';
export type TemplateType = 'marketing' | 'utility' | 'authentication';

export interface ButtonConfig {
    type: 'URL' | 'PHONE' | 'QUICK_REPLY';
    text: string;
    url?: string;
    phone_number?: string;
}

export interface VariableConfig {
    name: string;
    type: 'text' | 'date' | 'currency' | 'image' | 'video';
    default_value?: string;
    required: boolean;
}

export interface Template {
    id: string;
    template_id: string;
    template_name: string;
    language: string;
    header_media_type: HeaderMediaType;
    header_media_image?: string;
    header_media_video?: string;
    has_variables: boolean;
    variables_config?: VariableConfig[];
    has_buttons: boolean;
    buttons_config?: ButtonConfig[];
    template_type: TemplateType;
    preview_image_with_vars?: string;
    preview_image_without_vars?: string;
    assigned_clients?: string[];
    is_active: boolean;
    created_at: string;
    updated_at: string;
    body_text?: string;
    category?: string;
    status?: string;
    components?: any[];
}

export interface TemplateCreateRequest {
    template_id: string;
    template_name: string;
    language?: string;
    header_media_type?: HeaderMediaType;
    header_media_image?: File;
    header_media_video?: File;
    has_variables?: boolean;
    variables_config?: string;
    has_buttons?: boolean;
    buttons_config?: string;
    template_type?: TemplateType;
    preview_image_with_vars?: File;
    preview_image_without_vars?: File;
    assigned_clients?: string[];
}
