import { useEffect, useState, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import AppLayout from "@/components/AppLayout";
import { Search, Megaphone } from "lucide-react";
import { Input } from "@/components/ui/input";
import NoticeCard, { type NoticeCardData } from "@/components/NoticeCard";
import NoticeViewer from "@/components/NoticeViewer";

interface CtaButton {
  text: string;
  url: string;
  newTab: boolean;
}

interface NoticeEvent {
  id: string;
  title: string;
  event_date: string;
  event_time: string | null;
}

interface Notice {
  id: string;
  title: string;
  content: string;
  author_name: string;
  author_avatar_url?: string | null;
  is_pinned: boolean;
  created_at: string;
  image_url: string | null;
  cta_buttons: CtaButton[];
  event: NoticeEvent | null;
  requires_relay: boolean;
  category?: "notice" | "article" | null;
}

export default function NoticesPage() {
  const { user } = useAuth();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"todos" | "avisos" | "artigos" | "fixados" | "eventos">("todos");

  useEffect(() => {
    const fetchData = async () => {
      const { data } = await supabase
        .from("notices")
        .select("*, events(id, title, event_date, event_time)")
        .order("is_pinned", { ascending: false })
        .order("created_at", { ascending: false });
      if (!data) return;

      const filtered = data.filter((n: any) => !n.target_user_ids || (user && n.target_user_ids.includes(user.id)));

      // Buscar avatares dos autores
      const authorIds = Array.from(new Set(filtered.map((n: any) => n.author_id).filter(Boolean)));
      let avatarMap: Record<string, string | null> = {};
      if (authorIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, avatar_url")
          .in("user_id", authorIds as string[]);
        (profiles || []).forEach((p: any) => { avatarMap[p.user_id] = p.avatar_url; });
      }

      setNotices(filtered.map((d: any) => ({
        ...d,
        cta_buttons: Array.isArray(d.cta_buttons) ? d.cta_buttons : [],
        event: d.events || null,
        author_avatar_url: avatarMap[d.author_id] || null,
      })));
    };
    fetchData();
  }, [user]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") setFocusedId(null);
  }, []);

  useEffect(() => {
    if (focusedId) {
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
    return undefined;
  }, [focusedId, handleKeyDown]);

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });

  const visibleNotices = useMemo(() => {
    let arr = notices;
    if (filter === "fixados") arr = arr.filter((n) => n.is_pinned);
    if (filter === "eventos") arr = arr.filter((n) => !!n.event);
    if (filter === "avisos") arr = arr.filter((n) => (n.category || "notice") === "notice");
    if (filter === "artigos") arr = arr.filter((n) => n.category === "article");
    if (search.trim()) {
      const q = search.toLowerCase();
      arr = arr.filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q));
    }
    return arr;
  }, [notices, filter, search]);

  const featured = visibleNotices.find((n) => n.is_pinned);
  const others = visibleNotices.filter((n) => n.id !== featured?.id);
  const focusedNotice = notices.find((n) => n.id === focusedId);

  // viewer handles cta, share, event rendering
  return (
    <AppLayout>
      <div className="w-full">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Megaphone className="w-6 h-6 text-primary" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="font-heading font-bold text-4xl text-accent">Mural de Avisos</h2>
            <p className="text-sm text-muted-foreground">Comunicados e novidades do Formando Líderes</p>
          </div>
        </div>

        {/* Busca + filtros */}
        <div className="my-6 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar avisos..."
              className="pl-10 h-11 rounded-xl bg-card"
            />
          </div>
          <div className="flex gap-2">
            {([
              { key: "todos", label: "Todos" },
              { key: "avisos", label: "Avisos" },
              { key: "artigos", label: "Artigos" },
              { key: "fixados", label: "Fixados" },
              { key: "eventos", label: "Eventos" },
            ] as const).map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-4 h-11 rounded-xl text-sm font-medium transition-all ${
                  filter === f.key
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "bg-secondary text-foreground hover:bg-secondary/70"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {visibleNotices.length === 0 && (
          <div className="border-2 border-dashed rounded-2xl p-12 text-center bg-card">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-muted flex items-center justify-center mb-3">
              <Megaphone className="w-8 h-8 text-muted-foreground/60" strokeWidth={1.3} />
            </div>
            <p className="text-base font-heading font-bold text-foreground">Nenhum aviso encontrado</p>
            <p className="text-sm text-muted-foreground mt-1">
              {search ? "Tente outra busca." : "Aguarde, em breve novos avisos aparecerão aqui."}
            </p>
          </div>
        )}

        {/* Aviso fixado em destaque */}
        {featured && (
          <div className="mb-6">
            <NoticeCard
              variant="featured"
              notice={featured as unknown as NoticeCardData}
              onOpen={() => setFocusedId(featured.id)}
            />
          </div>
        )}

        {/* Demais avisos */}
        {others.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {others.map((n) => (
              <NoticeCard
                key={n.id}
                notice={n as unknown as NoticeCardData}
                onOpen={() => setFocusedId(n.id)}
              />
            ))}
          </div>
        )}
      </div>

      <NoticeViewer notice={focusedNotice as any} onClose={() => setFocusedId(null)} />
    </AppLayout>
  );
}
