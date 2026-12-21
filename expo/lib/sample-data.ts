import { useGlobalSearchParams } from "expo-router";

import type { GetHomeOutput, GetMeOutput, ListNoticesOutput } from "./api.gen";

/**
 * Sample-data mode, for store screenshots: a link with `lovable-sample-data=1` in its query turns it on and
 * `lovable-sample-data=0` turns it off. While on, the screens below show these made-up records in place of the
 * signed-in account and the server's answers. It lives in memory only, so restarting the app turns it off, and it
 * never writes anything.
 */
let on = false;

export function isSampleData(): boolean {
  return on;
}

/** Reads the link's switch and tells whether sample-data mode is on. Call it where a screen decides who may enter. */
export function useSampleData(): boolean {
  const flag = useGlobalSearchParams()["lovable-sample-data"];
  const value = Array.isArray(flag) ? flag[0] : flag;
  if (value === "1") on = true;
  else if (value === "0") on = false;
  return on;
}

const ago = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
const ahead = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

function notices(): ListNoticesOutput["notices"] {
  const base = { imageUrl: null, authorName: "Coordenação", requiresRelay: false };
  return [
    {
      ...base,
      id: "sample-notice-1",
      title: "Encontro de Líderes: confirme a presença da sua sala",
      excerpt: "O próximo encontro acontece no auditório. Confirme até quinta-feira quem representará a turma.",
      isPinned: true,
      isArticle: false,
      requiresRelay: true,
      read: false,
      createdAt: ago(2),
    },
    {
      ...base,
      id: "sample-notice-2",
      title: "Como conduzir uma conversa difícil com a turma",
      excerpt: "Três passos simples para ouvir todos os lados e chegar a um combinado que a sala inteira respeita.",
      isPinned: false,
      isArticle: true,
      read: false,
      createdAt: ago(20),
    },
    {
      ...base,
      id: "sample-notice-3",
      title: "Novas videoaulas sobre trabalho em equipe",
      excerpt: "Já estão disponíveis as aulas do módulo de colaboração. Assista e marque como concluídas.",
      isPinned: false,
      isArticle: false,
      read: true,
      createdAt: ago(50),
    },
    {
      ...base,
      id: "sample-notice-4",
      title: "O que faz um bom líder de sala?",
      excerpt: "Escuta, exemplo e constância: um artigo sobre os hábitos que aproximam o líder da sua turma.",
      isPinned: false,
      isArticle: true,
      read: true,
      createdAt: ago(98),
    },
    {
      ...base,
      id: "sample-notice-5",
      title: "Campanha do agasalho: organize a coleta na sua sala",
      excerpt: "As caixas de arrecadação ficam na entrada. Combine com a turma o dia da entrega.",
      isPinned: false,
      isArticle: false,
      read: true,
      createdAt: ago(150),
    },
    {
      ...base,
      id: "sample-notice-6",
      title: "Resultado da pesquisa de liderança liberado",
      excerpt: "Veja a avaliação da sua turma, os pontos fortes e as oportunidades de melhoria.",
      isPinned: false,
      isArticle: false,
      read: true,
      createdAt: ago(200),
    },
  ];
}

export function sampleMe(): GetMeOutput {
  return {
    userId: "sample-user",
    fullName: "Marina Albuquerque",
    className: "8º A",
    avatarUrl: null,
    isAdmin: false,
    hasReleasedResults: false,
  };
}

export function sampleHome(): GetHomeOutput {
  return {
    banners: [
      {
        id: "sample-banner-1",
        title: "Semana da Liderança",
        mediaUrl: "",
        isVideo: true,
        buttonText: "Saiba mais",
        buttonUrl: null,
        highlightColor: "#004f82",
        category: "Evento",
      },
      {
        id: "sample-banner-2",
        title: "Novo módulo: trabalho em equipe",
        mediaUrl: "",
        isVideo: true,
        buttonText: "Assistir",
        buttonUrl: null,
        highlightColor: "#1a5632",
        category: "Videoaulas",
      },
    ],
    notices: notices().slice(0, 3),
    events: [
      { id: "sample-event-1", title: "Encontro de Líderes", date: ahead(3), time: "14:00", description: null },
      { id: "sample-event-2", title: "Oficina de comunicação", date: ahead(10), time: "10:30", description: null },
    ],
    liveTitle: null,
    climatePending: true,
    xp: { total: 340, level: 4 },
    releasedResultIds: [],
  };
}

export function sampleNotices(): ListNoticesOutput {
  return { notices: notices() };
}
