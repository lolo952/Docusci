import { useState } from "react";

import { AuthPage } from "@/components/AuthPage";
import { ResetPasswordPage } from "@/components/ResetPasswordPage";
import { WorkspacePage } from "@/components/WorkspacePage";
import { clearAccessToken, getAccessToken, saveAccessToken } from "@/lib/api";

export default function App() {
  const [accessToken, setAccessToken] = useState(getAccessToken);
  const resetToken = new URLSearchParams(window.location.search).get("reset_token");

  function signOut() {
    clearAccessToken();
    setAccessToken("");
  }

  if (resetToken) {
    return <ResetPasswordPage token={resetToken} />;
  }

  if (!accessToken) {
    return (
      <AuthPage
        onAuthenticated={(token) => {
          saveAccessToken(token);
          setAccessToken(token);
        }}
      />
    );
  }

  return <WorkspacePage onSignOut={signOut} />;
}
