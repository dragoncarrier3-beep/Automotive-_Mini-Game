"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useApp } from "@/components/AppProvider";
import { BrandMark } from "@/components/AppShell";
import { Icon } from "@/components/Icon";
import { Field, Seg, useFeedback } from "@/components/ui";
import { login, register, switchToDemoAccount, ValidationError } from "@/lib/store";

type Errors = Partial<Record<"username" | "displayName" | "password" | "form", string>>;

export default function LoginPage() {
  const { t, me } = useApp();
  const { toast } = useFeedback();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">(() => (new URLSearchParams(window.location.search).get("mode") === "register" ? "register" : "login"));
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const validate = (): Errors => {
    const e: Errors = {};
    if (!username.trim()) e.username = t("required");
    else if (mode === "register" && !/^[A-Za-z0-9_]{3,20}$/.test(username.trim())) e.username = t("usernameRule");
    if (mode === "register" && !displayName.trim()) e.displayName = t("required");
    if (!password) e.password = t("required");
    else if (mode === "register" && password.length < 6) e.password = t("passwordRule");
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (busy) return;
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      if (mode === "login") {
        const u = await login(username, password);
        toast(`${t("welcomeBack")} ${u.displayName}`);
      } else {
        await register(username, displayName, password);
        toast(t("accountCreated"));
      }
      router.push("/");
    } catch (err) {
      if (err instanceof ValidationError) {
        if (err.message === "taken") setErrors({ username: t("usernameTaken") });
        else if (err.message === "bad") setErrors({ form: t("badLogin") });
        else setErrors({ form: t("required") });
      } else setErrors({ form: String(err) });
    } finally {
      setBusy(false);
    }
  };

  const quick = (k: "player" | "admin") => {
    switchToDemoAccount(k);
    router.push(k === "admin" ? "/admin" : "/");
  };

  return (
    <div className="mx-auto max-w-md space-y-5 py-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <BrandMark size={48} />
        <h1 className="section-title text-2xl">{mode === "login" ? t("loginTitle") : t("registerTitle")}</h1>
      </div>
      <Seg
        label={t("login")}
        value={mode}
        onChange={(m) => {
          setMode(m);
          setErrors({});
        }}
        options={[
          { value: "login", label: t("login") },
          { value: "register", label: t("register") },
        ]}
      />
      <form onSubmit={submit} noValidate className="card space-y-4 p-5">
        <p className="flex gap-2 rounded-xl border border-dashed border-demo/50 bg-[#1d1a08] p-3 text-xs leading-5 text-yellow-100">
          <Icon name="info" size={16} className="shrink-0" />
          {t("demoAuthNote")}
        </p>
        <Field id="f-user" label={t("username")} error={errors.username} hint={mode === "register" ? t("usernameRule") : undefined}>
          <input
            id="f-user"
            className="input"
            dir="ltr"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            aria-invalid={!!errors.username}
            aria-describedby={errors.username ? "f-user-err" : undefined}
            onChange={(e) => setUsername(e.target.value)}
          />
        </Field>
        {mode === "register" && (
          <Field id="f-name" label={t("displayName")} error={errors.displayName}>
            <input id="f-name" className="input" autoComplete="nickname" maxLength={32} value={displayName} aria-invalid={!!errors.displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </Field>
        )}
        <Field id="f-pass" label={t("password")} error={errors.password} hint={mode === "register" ? t("passwordRule") : undefined}>
          <div className="relative">
            <input
              id="f-pass"
              className="input pe-12"
              dir="ltr"
              type={show ? "text" : "password"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "f-pass-err" : undefined}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="button" className="absolute inset-y-0 end-0 flex w-11 items-center justify-center text-muted hover:text-ink" aria-label={show ? t("hidePassword") : t("showPassword")} aria-pressed={show} onClick={() => setShow((s) => !s)}>
              <Icon name={show ? "eyeOff" : "eye"} size={18} />
            </button>
          </div>
        </Field>
        {errors.form && (
          <p className="rounded-xl border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-red-200" role="alert">
            {errors.form}
          </p>
        )}
        <button type="submit" className="btn btn-primary min-h-12 w-full" disabled={busy}>
          {busy ? t("loading") : mode === "login" ? t("login") : t("register")}
        </button>
      </form>

      <div className="card space-y-3 border-dashed border-demo/40 p-4">
        <h2 className="text-sm font-bold text-demo">{t("quickDemo")}</h2>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn btn-ghost" onClick={() => quick("player")}>
            <Icon name="user" size={17} /> {t("asPlayer")}
          </button>
          <button className="btn btn-ghost" onClick={() => quick("admin")}>
            <Icon name="shield" size={17} /> {t("asAdmin")}
          </button>
        </div>
      </div>
      {me.isGuest && (
        <Link href="/" className="btn btn-quiet w-full">
          {t("continueGuest")}
        </Link>
      )}
    </div>
  );
}
