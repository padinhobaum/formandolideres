import { MessageCircle, Users, Lightbulb, Calendar, Target } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Lider, type LiderEstado } from "@/components/lider-ai/Lider";

interface SuggestionCard {
  icon: React.ElementType;
  text: string;
  color: string;
}

const SUGGESTIONS: SuggestionCard[] = [
  { icon: MessageCircle, text: "Como posso melhorar a comunicação com minha turma?", color: "text-blue-500" },
  { icon: Users, text: "Dicas para resolver conflitos entre alunos", color: "text-orange-500" },
  { icon: Lightbulb, text: "Como motivar colegas desmotivados?", color: "text-yellow-500" },
  { icon: Calendar, text: "Como organizar uma reunião de turma eficiente?", color: "text-purple-500" },
  { icon: Target, text: "Qual o papel do líder de classe?", color: "text-green-500" },
];

interface ChatEmptyStateProps {
  onSelectSuggestion: (text: string) => void;
  estado?: LiderEstado;
}

export function ChatEmptyState({ onSelectSuggestion, estado = "parado" }: ChatEmptyStateProps) {
  const { profile } = useAuth();
  const firstName = profile?.full_name?.trim().split(" ")[0] || "";
  return (
    <div className="flex flex-col items-center justify-center min-h-full gap-6 md:gap-10 px-4 py-6 md:py-12">
      {/* Mascot with glow */}
      <div className="relative animate-in zoom-in duration-500">
        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-primary/40 via-accent/30 to-primary/40 blur-3xl scale-110 animate-pulse" />
        <Lider estado={estado} tamanho={144} className="relative size-28 md:size-36 drop-shadow-xl" />
      </div>

      {/* Heading */}
      <div className="text-center space-y-3 max-w-xl animate-in fade-in slide-in-from-bottom-2 duration-500 delay-100">
        <h1 className="text-2xl md:text-4xl font-bold font-heading bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent leading-tight">
          Olá{firstName ? `, ${firstName}` : ""}!
          <br />
          Como posso te ajudar?
        </h1>
        <p className="text-muted-foreground text-sm md:text-base leading-relaxed px-4">
          Sou o <span className="font-semibold text-foreground">LíderAI</span>, seu assistente de liderança de sala de aula. Faça uma pergunta ou escolha uma sugestão abaixo.
        </p>
      </div>

      {/* Suggestion cards grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl animate-in fade-in slide-in-from-bottom-3 duration-500 delay-200">
        {SUGGESTIONS.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.text}
              onClick={() => onSelectSuggestion(s.text)}
              className="group flex items-start gap-3 p-4 rounded-xl border border-border/60 bg-card hover:bg-accent/5 hover:border-primary/40 hover:shadow-md transition-all text-left"
            >
              <div className={`shrink-0 w-9 h-9 rounded-lg bg-muted/50 flex items-center justify-center group-hover:scale-110 transition-transform ${s.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-sm text-foreground/80 group-hover:text-foreground transition-colors leading-snug pt-1">
                {s.text}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
