import {
  AlertCircle,
  ArrowUp,
  ArrowUpRight,
  Check,
  FileText,
  LoaderCircle,
  Lock,
  LogOut,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { toast } from "sonner";

import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { InlineCitation, InlineCitationQuote, InlineCitationText } from "@/components/ai-elements/inline-citation";
import { DictationButton, ListenButton } from "@/components/voice-controls";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  type ChatStatus,
} from "@/components/ai-elements/prompt-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, loadWorkspace, removeDocument, streamChat, updateProfile, uploadDocument } from "@/lib/api";
import type { ChatSource, StoredMessage, WorkspaceData, WorkspaceDocument } from "@/lib/types";

const maximumDocumentBytes = 25 * 1024 * 1024;

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function getDocumentMimeType(fileName: string) {
  const extension = fileName.split(".").pop()?.toLowerCase();
  if (extension === "pdf") return "application/pdf";
  if (extension === "txt") return "text/plain";
  if (extension === "md" || extension === "markdown") return "text/markdown";
  return null;
}

export function WorkspacePage({ onSignOut }: { onSignOut: () => void }) {
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [uploadingName, setUploadingName] = useState<string | null>(null);
  const [uploadStep, setUploadStep] = useState("");
  const [removingDocumentId, setRemovingDocumentId] = useState<string | null>(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshWorkspace = useCallback(async () => {
    try {
      const workspace = await loadWorkspace();
      setData(workspace);
      setLoadError("");
      setProfileName((current) => current || workspace.profile.display_name);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSignOut();
        return;
      }
      setLoadError(error instanceof Error ? error.message : "L’espace documentaire n’a pas pu être chargé.");
    }
  }, [onSignOut]);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  async function processUploadedFile(file: File) {
    if (!getDocumentMimeType(file.name)) {
      toast.error("Choisissez un fichier PDF, TXT ou Markdown.");
      return;
    }
    if (file.size === 0 || file.size > maximumDocumentBytes) {
      toast.error("Le fichier doit peser moins de 25 Mo et ne pas être vide.");
      return;
    }

    setUploadingName(file.name);
    setUploadStep("Téléversement, extraction et indexation…");
    try {
      const document = await uploadDocument(file);
      if (document.status === "failed") throw new Error(document.error_message ?? "Le document n’a pas pu être indexé.");
      await refreshWorkspace();
      toast.success("Le document est prêt à être interrogé.");
    } catch (error) {
      await refreshWorkspace();
      toast.error(error instanceof Error ? error.message : "Le document n’a pas pu être ajouté.");
    } finally {
      setUploadingName(null);
      setUploadStep("");
    }
  }

  async function handleFileSelection(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    await processUploadedFile(file);
  }

  function handleDragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    if (uploadingName === null) setIsDraggingFile(true);
  }

  function handleDragLeave(event: DragEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDraggingFile(false);
    }
  }

  async function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setIsDraggingFile(false);
    if (uploadingName !== null) return;
    const file = event.dataTransfer.files?.[0];
    if (file) await processUploadedFile(file);
  }

  async function handleRemoveDocument(documentId: string) {
    setRemovingDocumentId(documentId);
    try {
      await removeDocument(documentId);
      await refreshWorkspace();
      toast.success("Le document a été retiré de la bibliothèque.");
    } catch {
      toast.error("Le document n’a pas pu être retiré.");
    } finally {
      setRemovingDocumentId(null);
    }
  }

  async function handleProfileSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileSaving(true);
    try {
      const profile = await updateProfile(profileName);
      setProfileName(profile.display_name);
      await refreshWorkspace();
      setProfileDialogOpen(false);
      toast.success("Votre profil a été mis à jour.");
    } catch {
      toast.error("Votre profil n’a pas pu être enregistré.");
    } finally {
      setProfileSaving(false);
    }
  }

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6">
        {loadError ? (
          <div className="max-w-md text-center">
            <AlertCircle className="mx-auto mb-3 size-7 text-destructive" />
            <p className="text-sm text-destructive">{loadError}</p>
            <Button className="mt-4" variant="outline" onClick={() => void refreshWorkspace()}>Réessayer</Button>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-sm text-muted-foreground" role="status">
            <LoaderCircle className="size-5 animate-spin text-primary" />
            Chargement de votre espace documentaire…
          </div>
        )}
      </main>
    );
  }

  const readyDocuments = data.documents.filter((document) => document.status === "ready");
  const metrics = data.metrics;
  const averageLatency = metrics.average_latency_ms;
  const sourcedResponseRate = metrics.sourced_response_rate;
  const displayName = data.profile.display_name.trim() || "Mon compte";

  return (
    <main className="flex min-h-screen flex-col overflow-x-hidden bg-background md:h-screen md:min-h-0 md:overflow-hidden">
      <header className="flex min-h-16 items-center justify-between gap-4 border-b px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <img src="/docosci-mark.svg" alt="" aria-hidden="true" className="size-9 shrink-0" />
          <div className="min-w-0">
            <h1 className="truncate font-editorial text-xl text-foreground">DocuSci</h1>
            <p className="hidden text-xs text-muted-foreground sm:block">Espace documentaire scientifique</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Dialog open={profileDialogOpen} onOpenChange={setProfileDialogOpen}>
            <DialogTrigger asChild>
              <Button type="button" variant="ghost" className="gap-2 px-2" title="Modifier mon profil" aria-label={`Modifier le profil ${displayName}`}>
                <span className="flex size-8 items-center justify-center rounded-full bg-secondary text-sm font-medium text-secondary-foreground">
                  {displayName.slice(0, 1).toLocaleUpperCase("fr-FR")}
                </span>
                <span className="hidden max-w-36 truncate text-sm sm:inline">{displayName}</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Mon profil</DialogTitle>
                <DialogDescription>Modifiez le nom affiché dans DocuSci.</DialogDescription>
              </DialogHeader>
              <form className="space-y-4" onSubmit={(event) => void handleProfileSave(event)}>
                <div className="space-y-2">
                  <Label htmlFor="profile-display-name">Nom affiché</Label>
                  <Input id="profile-display-name" maxLength={80} minLength={2} onChange={(event) => setProfileName(event.currentTarget.value)} required value={profileName} />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setProfileDialogOpen(false)}>Annuler</Button>
                  <Button type="submit" disabled={profileSaving}>{profileSaving ? "Enregistrement…" : "Enregistrer"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          <Button type="button" variant="ghost" size="icon-sm" onClick={onSignOut} title="Se déconnecter" aria-label="Se déconnecter">
            <LogOut className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-4 py-4 sm:px-6 md:min-h-0">
        <section>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold tracking-wider uppercase text-primary">Espace de lecture</p>
              <h2 className="mt-0.5 font-editorial text-2xl text-foreground sm:text-3xl">Bibliothèque & recherche</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              {metrics.question_count} {metrics.question_count === 1 ? "question enregistrée" : "questions enregistrées"}
            </p>
          </div>
        </section>

        <section aria-label="Indicateurs" className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          <Metric label="Documents prêts" value={String(readyDocuments.length)} />
          <Metric label="Questions" value={String(metrics.question_count)} />
          <Metric label="Latence moyenne" value={averageLatency === null ? "—" : `${(averageLatency / 1000).toFixed(1)} s`} />
          <Metric label="Réponses sourcées" value={sourcedResponseRate === null ? "—" : `${sourcedResponseRate}%`} />
          <Metric label="Échecs récents" value={String(metrics.recent_errors)} />
        </section>

        <div className="grid min-h-[32rem] flex-1 grid-cols-1 gap-4 md:min-h-0 md:grid-cols-[minmax(17rem,0.72fr)_minmax(0,1.65fr)]">
          <aside
            aria-label="Bibliothèque de documents"
            className="flex min-h-72 flex-col overflow-hidden rounded-2xl border bg-card shadow-xs md:min-h-0"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={(event) => void handleDrop(event)}
          >
            <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3 sm:px-5">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-foreground">Documents</h2>
                <p className="text-xs text-muted-foreground">{data.documents.length} dans la bibliothèque</p>
              </div>
              <div className="shrink-0">
                <input ref={fileInputRef} type="file" accept=".pdf,.txt,.md,.markdown,application/pdf,text/plain,text/markdown" className="hidden" aria-label="Choisir un document" onChange={(event) => void handleFileSelection(event)} />
                <Button type="button" size="sm" className="rounded-xl px-3.5" aria-label="Importer un document" disabled={uploadingName !== null} onClick={() => fileInputRef.current?.click()}>
                  <Plus className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Importer</span>
                </Button>
              </div>
            </div>
            <div className="flex flex-1 flex-col overflow-y-auto">
              {uploadingName && (
                <div className="flex items-start gap-3 border-y bg-secondary/60 px-4 py-3 text-sm sm:px-5">
                  <LoaderCircle className="mt-0.5 size-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{uploadingName}</p>
                    <p className="text-xs text-muted-foreground">{uploadStep}</p>
                  </div>
                </div>
              )}
              {data.documents.length === 0 && !uploadingName ? (
                <div className={`mx-4 my-1 flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-8 text-center transition-colors ${isDraggingFile ? "border-primary bg-primary/5" : "border-border/80 bg-muted/35"}`}>
                  <div className="mb-3 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Upload className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">Glissez un article ici</h3>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">Ajoutez un article scientifique pour commencer.</p>
                  <p className="mt-2 text-xs text-muted-foreground">PDF, TXT ou Markdown · 25 Mo maximum</p>
                  <Button className="mt-4 rounded-xl bg-card" type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                    Choisir un fichier
                  </Button>
                </div>
              ) : (
                <div className="border-t">
                  {data.documents.map((document) => (
                    <DocumentRow key={document.id} document={document} isRemoving={removingDocumentId === document.id} onRemove={() => void handleRemoveDocument(document.id)} />
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1.5 px-4 py-3 text-xs text-muted-foreground sm:px-5">
              <Lock className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Fichiers privés · visibles par vous seul</span>
            </div>
          </aside>
          <ChatPane initialMessages={data.messages} hasReadyDocuments={readyDocuments.length > 0} onRefresh={refreshWorkspace} />
        </div>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border bg-card px-4 py-3 shadow-xs sm:px-5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground">{value}</p>
    </div>
  );
}

function DocumentRow({ document, isRemoving, onRemove }: { document: WorkspaceDocument; isRemoving: boolean; onRemove: () => void }) {
  const stateLabel = document.status === "ready" ? "Prêt" : document.status === "processing" ? "Analyse" : "Erreur";
  const badgeVariant = document.status === "failed" ? "destructive" : document.status === "ready" ? "secondary" : "outline";
  return (
    <article id={`doc-${document.id}`} className="scroll-mt-6 border-b px-3 py-3 last:border-b-0 sm:px-4">
      <div className="flex items-start gap-3">
        <FileText className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h3 className="min-w-0 flex-1 truncate text-sm font-medium" title={document.title}>{document.title}</h3>
            <Badge variant={badgeVariant}>
              {document.status === "ready" && <Check className="mr-1 size-3" aria-hidden="true" />}
              {stateLabel}
            </Badge>
          </div>
          <p className="mt-1 truncate text-xs text-muted-foreground" title={document.file_name}>{document.file_name} · {formatBytes(document.file_size_bytes)}</p>
          {document.status === "ready" && (
            <p className="mt-1 text-xs text-muted-foreground">{document.chunk_count} passages{document.page_count ? ` · ${document.page_count} p.` : ""}</p>
          )}
          {document.status === "failed" && document.error_message && (
            <p className="mt-1 flex items-start gap-1 text-xs text-destructive"><AlertCircle className="mt-0.5 size-3 shrink-0" aria-hidden="true" /><span>{document.error_message}</span></p>
          )}
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" size="icon-sm" variant="ghost" title={`Retirer ${document.title}`} aria-label={`Retirer ${document.title}`} disabled={isRemoving}>
              {isRemoving ? <LoaderCircle className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="sm:max-w-md">
            <AlertDialogHeader>
              <AlertDialogTitle>Retirer ce document ?</AlertDialogTitle>
              <AlertDialogDescription>« {document.title} » et ses passages indexés seront supprimés de votre espace.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={onRemove}>Retirer le document</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </article>
  );
}

function CitationList({ sources }: { sources: ChatSource[] }) {
  if (sources.length === 0) return null;
  return (
    <div className="mt-4 border-t pt-3">
      <p className="mb-2 text-xs font-medium text-muted-foreground">Références</p>
      <div className="space-y-3">
        {sources.map((source) => (
          <div key={`${source.marker}-${source.document_id}`} className="min-w-0">
            <InlineCitation>
              <InlineCitationText>
                <a className="break-words text-sm font-medium text-primary underline-offset-4 hover:underline" href={`#doc-${source.document_id}`}>
                  <span className="mr-1 font-semibold">[{source.marker}]</span>
                  {source.title}{source.page_number === null ? "" : ` · p. ${source.page_number}`}
                  <ArrowUpRight className="ml-1 inline size-3" aria-hidden="true" />
                </a>
              </InlineCitationText>
            </InlineCitation>
            {source.quote && <InlineCitationQuote className="mt-1 text-xs">{source.quote}</InlineCitationQuote>}
          </div>
        ))}
      </div>
    </div>
  );
}

const SUGGESTED_PROMPTS = [
  "Résumer la méthodologie",
  "Quelles sont les limites de l’étude ?",
  "Comparer deux articles",
  "Extraire les résultats clés",
];

function ChatPane({ initialMessages, hasReadyDocuments, onRefresh }: { initialMessages: StoredMessage[]; hasReadyDocuments: boolean; onRefresh: () => Promise<void> }) {
  const [messages, setMessages] = useState<StoredMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [chatError, setChatError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const isBusy = status === "submitted" || status === "streaming";

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [input]);

  useEffect(() => {
    if (status === "ready" || status === "error" || status === "submitted") {
      requestAnimationFrame(() => textareaRef.current?.focus({ preventScroll: true }));
    }
  }, [status]);

  async function sendQuestion(text: string) {
    const question = text.trim();
    if (!question || isBusy) return;
    const assistantId = crypto.randomUUID();
    setInput("");
    setChatError("");
    setStatus("submitted");
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", content: question, sources: [] },
      { id: assistantId, role: "assistant", content: "", sources: [] },
    ]);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await streamChat(question, {
        signal: controller.signal,
        onDelta: (delta) => {
          setStatus("streaming");
          setMessages((current) => current.map((message) => message.id === assistantId ? { ...message, content: message.content + delta } : message));
        },
        onDone: (sources) => {
          setMessages((current) => current.map((message) => message.id === assistantId ? { ...message, sources } : message));
        },
      });
      setStatus("ready");
      await onRefresh();
    } catch (error) {
      setMessages((current) => current.filter((message) => message.id !== assistantId || message.content.length > 0));
      if (error instanceof DOMException && error.name === "AbortError") {
        setStatus("ready");
      } else {
        setStatus("error");
        setInput(question);
        setChatError(error instanceof Error ? error.message : "La réponse n’a pas pu être terminée. Votre question reste enregistrée et peut être renvoyée.");
      }
      await onRefresh();
    } finally {
      abortRef.current = null;
    }
  }

  function stop() {
    abortRef.current?.abort();
  }

  return (
    <section aria-label="Conversation scientifique" className="flex min-h-[26rem] min-w-0 flex-col overflow-hidden rounded-2xl border bg-card shadow-xs md:min-h-0">
      <header className="flex items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <img src="/docosci-mark.svg" alt="" aria-hidden="true" className="size-8 shrink-0" />
          <h2 className="truncate font-editorial text-lg font-medium text-foreground">Assistant documentaire</h2>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {messages.length > 0 && <span className="text-xs text-muted-foreground">{messages.length} messages</span>}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              hasReadyDocuments ? "bg-emerald-50 text-emerald-700" : "bg-amber-100/80 text-amber-800"
            }`}
          >
            <span className={`size-1.5 rounded-full ${hasReadyDocuments ? "bg-emerald-600" : "bg-amber-600"}`} aria-hidden="true" />
            {hasReadyDocuments ? "Prêt pour vos questions" : "En attente de documents indexés"}
          </span>
        </div>
      </header>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <Conversation className="h-full min-h-[8rem]">
          <ConversationContent className="gap-6 px-4 py-4 sm:px-6">
            {messages.length === 0 ? (
              <div className="flex min-h-[16rem] flex-1 flex-col items-center justify-center px-4 py-6 text-center">
                <h3 className="font-editorial text-2xl font-medium text-foreground">Commencez une recherche documentaire</h3>
                <p className="mt-2 max-w-md text-sm text-muted-foreground">
                  {hasReadyDocuments
                    ? "Posez vos questions sur vos documents : chaque réponse cite ses sources avec le titre et la page."
                    : "Importez un article, puis posez vos questions : chaque réponse cite ses sources avec le titre et la page."}
                </p>
                <div className="mt-5 flex max-w-lg flex-wrap items-center justify-center gap-2">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="rounded-full border bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-2xs transition-colors hover:bg-muted"
                      onClick={() => {
                        if (hasReadyDocuments) {
                          void sendQuestion(prompt);
                        } else {
                          setInput(prompt);
                          textareaRef.current?.focus();
                        }
                      }}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message) => (
                <Message key={message.id} from={message.role}>
                  <MessageContent className={message.role === "user" ? "max-w-[88%] group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground" : "max-w-full"}>
                    {message.content && <MessageResponse>{message.content}</MessageResponse>}
                    {message.role === "assistant" && <CitationList sources={message.sources} />}
                    {message.role === "assistant" && message.content.trim() && !(isBusy && message.id === messages.at(-1)?.id) && <ListenButton text={message.content} />}
                  </MessageContent>
                </Message>
              ))
            )}
            {isBusy && messages.at(-1)?.role === "assistant" && !messages.at(-1)?.content && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status" aria-live="polite">
                <LoaderCircle className="size-4 animate-spin text-primary" aria-hidden="true" />
                <span>Recherche des passages pertinents…</span>
              </div>
            )}
          </ConversationContent>
          <ConversationScrollButton title="Revenir aux derniers messages" />
        </Conversation>
      </div>
      <div className="border-t px-4 py-3 sm:px-5">
        {chatError && <p className="mb-2 flex items-start gap-2 text-sm text-destructive" role="alert"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span>{chatError}</span></p>}
        <PromptInput className="flex-row items-end gap-2 rounded-xl px-3 py-1.5" onSubmit={(message) => void sendQuestion(message.text)}>
          <PromptInputTextarea ref={textareaRef} rows={1} value={input} onChange={(event) => setInput(event.currentTarget.value)} placeholder="Posez une question sur vos documents…" className="min-h-0 max-h-36 overflow-y-auto px-1 py-1.5 text-sm leading-5" aria-label="Votre question" />
          <div className="flex shrink-0 items-center gap-1 pb-0.5">
            <DictationButton value={input} onChange={setInput} disabled={isBusy} />
            <PromptInputSubmit className="size-9 rounded-xl" status={status} onStop={stop} disabled={status === "ready" || status === "error" ? !input.trim() : false} aria-label={isBusy ? "Arrêter la réponse" : "Envoyer la question"}>
              {!isBusy && status !== "error" ? <ArrowUp className="size-4" /> : undefined}
            </PromptInputSubmit>
          </div>
        </PromptInput>
        <p className="mt-1.5 text-[11px] text-muted-foreground">Les réponses citent leurs sources : [S1], [S2]…</p>
      </div>
    </section>
  );
}
