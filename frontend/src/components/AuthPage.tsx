import { ArrowRight, Mail, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPassword, signIn, signUp } from "@/lib/api";

type AuthMode = "sign-in" | "sign-up" | "forgot";

export function AuthPage({ onAuthenticated }: { onAuthenticated: (token: string) => void }) {
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [actionUrl, setActionUrl] = useState("");
  const [actionLabel, setActionLabel] = useState("");

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setMessage("");
    setErrorMessage("");
    setActionUrl("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setMessage("");
    setErrorMessage("");
    setActionUrl("");
    try {
      if (mode === "forgot") {
        const result = await forgotPassword(email);
        setMessage(result.message);
        if (result.reset_url) {
          setActionUrl(result.reset_url);
          setActionLabel("Réinitialiser mon mot de passe");
        }
        return;
      }
      if (mode === "sign-up") {
        const result = await signUp(email, displayName.trim(), password);
        setMessage("Vérifiez votre boîte mail pour confirmer votre adresse avant de vous connecter.");
        if (result.verification_url) {
          setActionUrl(result.verification_url);
          setActionLabel("Confirmer mon adresse e-mail");
        }
        return;
      }
      const result = await signIn(email, password);
      onAuthenticated(result.access_token);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : mode === "sign-in"
            ? "Connexion impossible. Vérifiez votre adresse et votre mot de passe."
            : "Cette demande n’a pas pu aboutir. Vérifiez les informations saisies puis réessayez.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  function socialSignIn() {
    setErrorMessage("La connexion Google nécessite une configuration OAuth propre à votre déploiement.");
    setMessage("");
  }

  const title = mode === "sign-up" ? "Créer un compte" : mode === "forgot" ? "Réinitialiser le mot de passe" : "Bienvenue sur DocuSci";
  const submitLabel = mode === "sign-up" ? "Créer mon compte" : mode === "forgot" ? "Envoyer le lien" : "Se connecter";

  return (
    <main className="flex min-h-screen flex-col bg-background">
      <header className="flex items-center gap-3 border-b px-6 py-4">
        <img src="/docosci-mark.svg" alt="" aria-hidden="true" className="size-9" />
        <span className="font-editorial text-xl text-foreground">DocuSci</span>
      </header>
      <div className="flex flex-1 items-center justify-center px-5 py-10">
        <section className="w-full max-w-sm">
          <div className="mb-7">
            <p className="text-xs font-medium uppercase text-primary">Espace documentaire scientifique</p>
            <h1 className="mt-2 text-3xl text-foreground">{title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {mode === "forgot" ? "Un lien sécurisé sera envoyé à votre adresse électronique." : "Retrouvez vos documents et votre conversation enregistrée."}
            </p>
          </div>

          {mode !== "forgot" && (
            <div className="mb-5 grid gap-2">
              <Button type="button" variant="outline" className="google-auth-button w-full justify-center gap-3" disabled={isBusy} onClick={() => socialSignIn()}>
                <img src="/google-g.svg" alt="" aria-hidden="true" className="size-4" />
                Continuer avec Google
              </Button>
            </div>
          )}

          {mode !== "forgot" && (
            <div className="mb-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              <span>ou avec votre adresse e-mail</span>
              <span className="h-px flex-1 bg-border" />
            </div>
          )}

          <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
            {mode === "sign-up" && (
              <div className="space-y-2">
                <Label htmlFor="display-name">Nom affiché</Label>
                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="display-name" autoComplete="name" className="pl-9" maxLength={80} minLength={2} onChange={(event) => setDisplayName(event.currentTarget.value)} required value={displayName} />
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Adresse e-mail</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="email" type="email" autoComplete="email" className="pl-9" onChange={(event) => setEmail(event.currentTarget.value)} required value={email} />
              </div>
            </div>
            {mode !== "forgot" && (
              <div className="space-y-2">
                <Label htmlFor="password">Mot de passe</Label>
                <Input id="password" type="password" autoComplete={mode === "sign-up" ? "new-password" : "current-password"} minLength={8} onChange={(event) => setPassword(event.currentTarget.value)} required value={password} />
              </div>
            )}
            {errorMessage && <p className="text-sm text-destructive" role="alert">{errorMessage}</p>}
            {message && <p className="text-sm text-primary" role="status">{message}</p>}
            {actionUrl && (
              <Button asChild type="button" variant="outline" className="w-full">
                <a href={actionUrl}>{actionLabel}</a>
              </Button>
            )}
            <Button className="w-full justify-between" disabled={isBusy} type="submit">
              <span>{isBusy ? "Un instant…" : submitLabel}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
            {mode === "sign-in" ? (
              <>
                <Button type="button" variant="link" className="h-auto p-0" onClick={() => changeMode("forgot")}>Mot de passe oublié ?</Button>
                <Button type="button" variant="link" className="h-auto p-0" onClick={() => changeMode("sign-up")}>Créer un compte</Button>
              </>
            ) : (
              <Button type="button" variant="link" className="h-auto p-0" onClick={() => changeMode("sign-in")}>Retour à la connexion</Button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
