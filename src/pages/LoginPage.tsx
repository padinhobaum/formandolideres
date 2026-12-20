import { useState } from "react";
import { useNavigate, Link } from "@/lib/router-compat";
import { useAuth } from "@/contexts/AuthContext";
import { maintenanceConfig } from "@/config/maintenance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Mail, Lock, ArrowRight, Eye, EyeOff } from "lucide-react";
import garotoAsset from "@/assets/Garoto_usando_iPad.png.asset.json";
import PWAInstallBanner from "@/components/PWAInstallBanner";

export default function LoginPage() {
  const { signIn, resetPassword, session } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [showPassword, setShowPassword] = useState(false);

  if (session) {
    navigate(
      maintenanceConfig.enabled ? maintenanceConfig.redirectPath : "/dashboard",
      { replace: true }
    );
    return null;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      toast.error("Credenciais inválidas. Verifique seu e-mail e senha.");
    } else {
      navigate(
        maintenanceConfig.enabled ? maintenanceConfig.redirectPath : "/dashboard"
      );
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await resetPassword(email);
    setLoading(false);
    if (error) {
      toast.error("Erro ao enviar e-mail de recuperação.");
    } else {
      toast.success("E-mail de recuperação enviado. Verifique sua caixa de entrada.");
      setMode("login");
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Branding (desktop only) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden flex-col items-center justify-center p-12">
        {/* Background image */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${garotoAsset.url})` }}
        />
        {/* Blue gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/95 via-[hsl(207,100%,24%)]/95 to-[hsl(207,100%,18%)]/95" />

        {/* Decorative circles - floating animation */}
        <div className="absolute top-[-10%] right-[-10%] w-[50%] aspect-square rounded-full bg-primary-foreground/5 animate-[float_8s_ease-in-out_infinite]" />
        <div className="absolute bottom-[-15%] left-[-10%] w-[60%] aspect-square rounded-full bg-primary-foreground/5 animate-[float_10s_ease-in-out_infinite_reverse]" />
        <div className="absolute top-[40%] left-[10%] w-20 h-20 rounded-full bg-accent/30 animate-pulse" />
        <div className="absolute top-[20%] right-[20%] w-12 h-12 rounded-full bg-primary-foreground/10 animate-[float_6s_ease-in-out_infinite]" />

        <div className="relative z-10 text-center max-w-md animate-fade-in">
          <img
            src="/lovable-uploads/footer-logo.png"
            alt="Formando Líderes"
            className="h-20 w-auto mx-auto mb-8 brightness-0 invert hover:scale-105 transition-transform duration-500"
          />
          <h1 className="font-heading text-3xl font-bold text-primary-foreground mb-4 animate-fade-in" style={{ animationDelay: "0.15s", animationFillMode: "backwards" }}>
            Portal do Líder
          </h1>
          <p className="text-primary-foreground/80 text-lg font-body leading-relaxed animate-fade-in" style={{ animationDelay: "0.3s", animationFillMode: "backwards" }}>
            Acesse o portal para gerenciar sua turma, acompanhar avisos e participar do fórum de líderes.
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap justify-center gap-2 mt-8">
            {["Fórum", "Videoaulas", "Avisos", "LíderAI"].map((f, i) => (
              <span
                key={f}
                className="px-4 py-1.5 rounded-full bg-primary-foreground/10 text-primary-foreground/90 text-sm font-body border border-primary-foreground/10 animate-fade-in hover:bg-primary-foreground/20 hover:scale-105 transition-all cursor-default"
                style={{ animationDelay: `${0.45 + i * 0.1}s`, animationFillMode: "backwards" }}
              >
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="flex-1 flex items-center justify-center p-6 bg-background">
        <div className="w-full max-w-sm animate-fade-in">
          {/* Mobile logo */}
          <div className="lg:hidden flex justify-center mb-8 animate-scale-in">
            <img
              alt="Formando Líderes"
              className="h-14 w-auto hover:scale-105 transition-transform duration-300"
              src="/lovable-uploads/d52473b9-ea3a-4883-9166-d1045f638583.png"
            />
          </div>

          <div className="text-center mb-8 animate-fade-in" style={{ animationDelay: "0.1s", animationFillMode: "backwards" }}>
            <h2 className="font-heading text-2xl font-bold text-foreground">
              {mode === "login" ? "Bem-vindo de volta!" : "Recuperar senha"}
            </h2>
            <p className="text-muted-foreground mt-1 font-body">
              {mode === "login"
                ? "Acesse o Portal do Líder"
                : "Enviaremos um link para redefinir sua senha"}
            </p>
          </div>

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-sm font-body font-medium">
                  E-mail
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="pl-10 h-11"
                    placeholder="seu@email.com"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-sm font-body font-medium">
                  Senha
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="pl-10 pr-10 h-11"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setMode("reset")}
                  className="text-sm text-primary hover:underline font-body"
                >
                  Esqueceu a senha?
                </button>
              </div>

              <Button
                type="submit"
                className="w-full h-11 gap-2 text-base font-body transition-all duration-300 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0"
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                    Entrando...
                  </span>
                ) : (
                  <>
                    Entrar
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="reset-email" className="text-sm font-body font-medium">
                  E-mail
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="reset-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="pl-10 h-11"
                    placeholder="seu@email.com"
                  />
                </div>
              </div>
              <Button
                type="submit"
                className="w-full h-11 gap-2 text-base font-body"
                disabled={loading}
              >
                {loading ? "Enviando..." : "Enviar link de recuperação"}
              </Button>
              <button
                type="button"
                onClick={() => setMode("login")}
                className="w-full text-sm text-primary hover:underline font-body mt-2"
              >
                ← Voltar ao login
              </button>
            </form>
          )}

          <div className="mt-6">
            <PWAInstallBanner />
          </div>

          {/* Legal links */}
          <div className="mt-8 pt-6 border-t border-border/40 flex items-center justify-center gap-4 text-xs">
            <Link to="/politica-de-privacidade" className="text-muted-foreground hover:text-primary transition-colors">
              Política de Privacidade
            </Link>
            <span className="text-muted-foreground/40">·</span>
            <Link to="/termos-de-uso" className="text-muted-foreground hover:text-primary transition-colors">
              Termos de Uso
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
