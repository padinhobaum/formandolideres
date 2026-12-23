import { useCallback, useEffect, useMemo, useState } from "react";
import { BellRing, Search, Send } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { APP_NOTIFICATION_DESTINATIONS, type AppNotificationPath } from "@/lib/app-notifications";
import { sendAppNotification } from "@/lib/appNotifications.functions";

type Audience = "all" | "leaders" | "admins" | "users";
interface Person { user_id: string; full_name: string | null; class_name: string | null; avatar_url: string | null }
interface Dispatch {
  id: string; kind: string; title: string; body: string; audience: string; status: string;
  devices_sent: number; devices_failed: number; created_at: string; target_user_ids: string[] | null;
}

const TITLE_MAX = 60;
const BODY_MAX = 180;
const AUDIENCES: { value: Audience; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "leaders", label: "Somente líderes" },
  { value: "admins", label: "Somente coordenação" },
  { value: "users", label: "Pessoas específicas" },
];
const KIND_LABELS: Record<string, string> = {
  manual: "Manual", notice: "Aviso", article: "Artigo", video: "Videoaula", live: "Ao vivo", forum: "Fórum",
};
const HOME_VALUE = "home"; // the select cannot hold an empty value

function audienceLabel(dispatch: Dispatch): string {
  if (dispatch.audience === "users") return `${dispatch.target_user_ids?.length ?? 0} pessoa(s)`;
  return AUDIENCES.find((item) => item.value === dispatch.audience)?.label ?? "Todos";
}

function outcome(dispatch: Dispatch): string {
  if (dispatch.status === "pending" || dispatch.status === "sending") return "Enviando…";
  if (dispatch.status === "failed") return "Não foi possível enviar";
  if (dispatch.devices_sent === 0) return "Nenhum aparelho com notificações ativadas nesse público";
  return `Entregue a ${dispatch.devices_sent} aparelho(s)`;
}

export default function AdminAppNotifications() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<Audience>("all");
  const [path, setPath] = useState<AppNotificationPath>("");
  const [people, setPeople] = useState<Person[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState<Dispatch[]>([]);

  const loadHistory = useCallback(async () => {
    const { data } = await supabase
      .from("push_dispatches")
      .select("id, kind, title, body, audience, status, devices_sent, devices_failed, created_at, target_user_ids")
      .order("created_at", { ascending: false })
      .limit(15);
    if (data) setHistory(data as Dispatch[]);
  }, []);

  useEffect(() => {
    void loadHistory();
    supabase
      .from("profiles")
      .select("user_id, full_name, class_name, avatar_url")
      .order("full_name")
      .then(({ data }) => {
        if (data) setPeople(data);
      });
  }, [loadHistory]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return people;
    return people.filter((p) => p.full_name?.toLowerCase().includes(q) || p.class_name?.toLowerCase().includes(q));
  }, [people, search]);

  const ready = title.trim().length > 0 && body.trim().length > 0 && (audience !== "users" || selected.length > 0);
  const audienceText =
    audience === "users" ? `${selected.length} pessoa(s) escolhida(s)` : AUDIENCES.find((a) => a.value === audience)?.label.toLowerCase();

  async function send() {
    setSending(true);
    try {
      await sendAppNotification({
        data: { title: title.trim(), body: body.trim(), audience, path, ...(audience === "users" ? { targetUserIds: selected } : {}) },
      });
      toast.success("Notificação enviada para os celulares.");
      setTitle("");
      setBody("");
      setSelected([]);
      setPath("");
      await loadHistory();
      // The delivery count arrives a few seconds later.
      window.setTimeout(() => void loadHistory(), 4000);
      window.setTimeout(() => void loadHistory(), 12000);
    } catch {
      toast.error("Não foi possível enviar a notificação. Tente novamente.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BellRing className="w-4 h-4 text-primary" strokeWidth={1.5} /> Nova notificação
          </CardTitle>
          <CardDescription>
            Aparece na tela do celular de quem tem o aplicativo instalado e ativou as notificações.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="push-title" className="text-sm">Título</Label>
              <span className="text-[11px] text-muted-foreground">{title.length}/{TITLE_MAX}</span>
            </div>
            <Input id="push-title" value={title} maxLength={TITLE_MAX} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Reunião de líderes amanhã" />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="push-body" className="text-sm">Mensagem</Label>
              <span className="text-[11px] text-muted-foreground">{body.length}/{BODY_MAX}</span>
            </div>
            <Textarea id="push-body" value={body} maxLength={BODY_MAX} rows={3} onChange={(e) => setBody(e.target.value)} placeholder="Ex.: Às 10h, na sala 12. Contamos com você." />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="text-sm">Enviar para</Label>
              <Select value={audience} onValueChange={(value) => setAudience(value as Audience)}>
                <SelectTrigger aria-label="Enviar para"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {AUDIENCES.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm">Ao tocar, abrir</Label>
              <Select value={path || HOME_VALUE} onValueChange={(value) => setPath(value === HOME_VALUE ? "" : (value as AppNotificationPath))}>
                <SelectTrigger aria-label="Ao tocar, abrir"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {APP_NOTIFICATION_DESTINATIONS.map((item) => (
                    <SelectItem key={item.path || HOME_VALUE} value={item.path || HOME_VALUE}>{item.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {audience === "users" && (
            <div className="border bg-background rounded-lg p-3 space-y-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome ou turma..." className="h-8 text-xs pl-8" />
              </div>
              {selected.length > 0 && (
                <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
                  <span>{selected.length} selecionado(s)</span>
                  <button type="button" onClick={() => setSelected([])} className="text-destructive hover:underline">Limpar</button>
                </div>
              )}
              <div className="max-h-48 overflow-y-auto space-y-1">
                {shown.map((person) => (
                  <label key={person.user_id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-secondary/50 p-1.5 rounded-lg transition-colors">
                    <input
                      type="checkbox"
                      checked={selected.includes(person.user_id)}
                      onChange={(e) =>
                        setSelected(e.target.checked ? [...selected, person.user_id] : selected.filter((id) => id !== person.user_id))
                      }
                    />
                    <Avatar className="w-6 h-6 shrink-0">
                      <AvatarImage src={person.avatar_url || undefined} />
                      <AvatarFallback className="text-[8px] font-bold bg-secondary text-secondary-foreground">
                        {person.full_name?.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <span className="min-w-0 truncate">{person.full_name}</span>
                    {person.class_name && <span className="text-muted-foreground text-xs shrink-0">({person.class_name})</span>}
                  </label>
                ))}
                {shown.length === 0 && <p className="text-xs text-muted-foreground">Nenhum usuário encontrado.</p>}
              </div>
            </div>
          )}

          <Button onClick={() => setConfirming(true)} disabled={!ready || sending}>
            <Send className="w-4 h-4 mr-2" strokeWidth={1.5} />
            {sending ? "Enviando…" : "Enviar notificação"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Últimos envios</CardTitle>
          <CardDescription>Inclui as notificações automáticas de avisos, artigos, videoaulas, transmissões e Fórum.</CardDescription>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma notificação enviada ainda.</p>
          ) : (
            <ul className="divide-y">
              {history.map((item) => (
                <li key={item.id} className="py-3 grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{item.title}</p>
                    <p className="text-sm text-muted-foreground truncate">{item.body}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(item.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })} · {audienceLabel(item)} · {outcome(item)}
                    </p>
                  </div>
                  <Badge variant="secondary" className="shrink-0 self-start">{KIND_LABELS[item.kind] ?? item.kind}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Enviar esta notificação?</AlertDialogTitle>
            <AlertDialogDescription>
              "{title.trim()}" será enviada agora para {audienceText}. Depois de enviada, não é possível cancelar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void send()}>Enviar agora</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
