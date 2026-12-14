export interface Profile {
  id: string;
  display_name: string;
}

export interface AuthResponse {
  access_token: string;
  profile: Profile;
  message?: string | null;
  verification_url?: string | null;
}

export interface WorkspaceDocument {
  id: string;
  title: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  status: "ready" | "processing" | "failed";
  page_count: number | null;
  chunk_count: number;
  character_count: number;
  error_message: string | null;
}

export interface ChatSource {
  marker: string;
  document_id: string;
  title: string;
  page_number: number | null;
  quote: string;
  similarity?: number;
}

export interface StoredMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources: ChatSource[];
}

export interface WorkspaceMetrics {
  document_count: number;
  question_count: number;
  average_latency_ms: number | null;
  sourced_response_rate: number | null;
  recent_errors: number;
}

export interface WorkspaceData {
  profile: Profile;
  conversation_id: string;
  documents: WorkspaceDocument[];
  messages: StoredMessage[];
  metrics: WorkspaceMetrics;
}
