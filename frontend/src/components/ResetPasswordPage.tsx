import { ArrowRight, KeyRound } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPassword } from "@/lib/api";

export function ResetPasswordPage({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setMessage("");
    if (password !== confirmation) {
      setErrorMessage("Les deux mots de passe ne correspondent pas.");
      return;
    }
    setIsBusy(true);
    try {
      const result = await resetPassword(token, password);
      setMessage(result.message);
      window.history.replaceState({}, "", "/");
      window.setTimeout(() => window.location.assign("/"), 900);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Le mot de passe n’a pas pu être modifié. Demandez un nouveau lien.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-background">
      <header className="flex items-center gap-3 border-b px-6 py-4">
        <img src="/docosci-mark.svg" alt="" aria-hidden="true" className="size-9" />
        <span className="font-editorial text-xl text-foreground">DocuSci</span>
      </header>
      <div className="flex flex-1 items-center justify-center px-5 py-10">
        <section className="w-full max-w-sm">
          <div className="mb-7">
            <p className="text-xs font-medium uppercase text-primary">Sécurité du compte</p>
            <h1 className="mt-2 text-3xl text-foreground">Nouveau mot de passe</h1>
            <p className="mt-2 text-sm text-muted-foreground">Choisissez un mot de passe d’au moins huit caractères.</p>
          </div>
          <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
            <div className="space-y-2">
              <Label htmlFor="new-password">Nouveau mot de passe</Label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="new-password" type="password" autoComplete="new-password" className="pl-9" minLength={8} onChange={(event) => setPassword(event.currentTarget.value)} required value={password} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirmer le mot de passe</Label>
              <Input id="confirm-password" type="password" autoComplete="new-password" minLength={8} onChange={(event) => setConfirmation(event.currentTarget.value)} required value={confirmation} />
            </div>
            {errorMessage && <p className="text-sm text-destructive" role="alert">{errorMessage}</p>}
            {message && <p className="text-sm text-primary" role="status">{message}</p>}
            <Button className="w-full justify-between" disabled={isBusy} type="submit">
              <span>{isBusy ? "Un instant…" : "Enregistrer le mot de passe"}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </form>
          <Button asChild variant="link" className="mt-5 px-0"><a href="/">Retour à la connexion</a></Button>
        </section>
      </div>
    </main>
  );
}
