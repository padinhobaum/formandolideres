import { useEffect, useState } from "react";
import { History, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

interface Conversation {
  id: string;
  title: string;
  last_message_at: string;
}

/** The signed-in person's saved LíderAI conversations, in a side panel: open one to continue it, or delete it. */
export function ChatHistory({
  activeId,
  onSelect,
  onDeleted,
}: {
  activeId: string | null;
  onSelect: (id: string) => void;
  onDeleted: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [deleting, setDeleting] = useState<Conversation | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setFailed(false);
    void supabase
      .from("ai_conversations")
      .select("id, title, last_message_at")
      .order("last_message_at", { ascending: false })
      .order("id")
      .limit(100)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setFailed(true);
        else setConversations(data);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const remove = async (conversation: Conversation) => {
    const { error } = await supabase.from("ai_conversations").delete().eq("id", conversation.id);
    if (error) {
      toast.error("Não foi possível apagar a conversa");
      return;
    }
    setConversations((current) => current?.filter((item) => item.id !== conversation.id) ?? null);
    onDeleted(conversation.id);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground gap-1.5 shrink-0" aria-label="Histórico">
            <History className="w-4 h-4" />
            <span className="hidden sm:inline text-xs">Histórico</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-sm">
          <SheetHeader className="border-b px-4 py-4 text-left">
            <SheetTitle className="font-heading">Histórico</SheetTitle>
            <SheetDescription>Suas conversas com o LíderAI.</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {failed ? (
              <p className="p-3 text-sm text-destructive">Não foi possível carregar o histórico. Feche e abra de novo.</p>
            ) : conversations === null ? (
              <div className="space-y-2 p-2" aria-label="Carregando o histórico">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="h-12 animate-pulse rounded-lg bg-muted" />
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <p className="p-3 text-sm text-muted-foreground">
                Suas conversas com o LíderAI aparecem aqui depois da primeira pergunta.
              </p>
            ) : (
              <ul className="space-y-1">
                {conversations.map((conversation) => (
                  <li
                    key={conversation.id}
                    className={cn(
                      "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1 rounded-lg",
                      conversation.id === activeId ? "bg-accent/15" : "hover:bg-muted",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSelect(conversation.id);
                      }}
                      className="min-w-0 rounded-lg px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <span className="block truncate text-sm font-medium text-foreground">{conversation.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(conversation.last_message_at), { addSuffix: true, locale: ptBR })}
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="mr-1 text-muted-foreground hover:text-destructive"
                      aria-label={`Apagar a conversa ${conversation.title}`}
                      onClick={() => setDeleting(conversation)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </SheetContent>
      </Sheet>
      <AlertDialog open={deleting !== null} onOpenChange={(next) => !next && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar esta conversa?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleting?.title}" sai do histórico no site e no aplicativo. Não é possível desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleting) void remove(deleting);
              }}
            >
              Apagar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
