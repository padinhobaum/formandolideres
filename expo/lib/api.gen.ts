// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface AskLiderAiInput {
  /**
   * @minItems 1
   * @maxItems 100
   */
  messages: {
    role: "user" | "assistant";
    content: string;
  }[];
  conversationId?: string | null;
}
export interface AskLiderAiOutput {
  reply: string;
  conversationId: string | null;
}
/** Sends the conversation so far to the LíderAI and returns its next answer. */
export function askLiderAi(input: AskLiderAiInput): Promise<AskLiderAiOutput> {
  return api.post<AskLiderAiOutput>(`/api/public/lider-ai`, input);
}

export interface BlockUserInput {
  userId: string;
}
export interface BlockUserOutput {
  ok: true | "__unknown__";
}
export function blockUser(input: BlockUserInput): Promise<BlockUserOutput> {
  return api.post<BlockUserOutput>(`/api/public/blocks`, input).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as BlockUserOutput);
}

export interface CompleteVideoLessonInput {
  id: string;
}
export interface CompleteVideoLessonOutput {
  alreadyCompleted: boolean;
  xpEarned: number;
}
export function completeVideoLesson(input: CompleteVideoLessonInput): Promise<CompleteVideoLessonOutput> {
  const { id, ...rest } = input;
  return api.post<CompleteVideoLessonOutput>(`/api/public/videos/${encodeURIComponent(String(id))}/complete`, rest);
}

export interface CreateForumReplyInput {
  id: string;
  content: string;
  parentReplyId?: string;
}
export interface CreateForumReplyOutput {
  id: string;
  parentId: string | null;
  author: {
    id: string | null;
    name: string;
    avatarUrl: string | null;
    isAdmin: boolean;
  };
  content: string;
  createdAt: string;
  mine: boolean;
  imageUrl: string | null;
  likeCount: number;
  liked: boolean;
}
export function createForumReply(input: CreateForumReplyInput): Promise<CreateForumReplyOutput> {
  const { id, ...rest } = input;
  return api.post<CreateForumReplyOutput>(`/api/public/forum/${encodeURIComponent(String(id))}/replies`, rest);
}

export interface CreateForumTopicInput {
  title: string;
  content: string;
  categoryId?: string;
}
export interface CreateForumTopicOutput {
  id: string;
  title: string;
  excerpt: string;
  imageUrl: string | null;
  author: {
    id: string | null;
    name: string;
    avatarUrl: string | null;
    isAdmin: boolean;
  };
  categoryId: string | null;
  isPinned: boolean;
  replyCount: number;
  createdAt: string;
  mine: boolean;
}
export function createForumTopic(input: CreateForumTopicInput): Promise<CreateForumTopicOutput> {
  return api.post<CreateForumTopicOutput>(`/api/public/forum`, input);
}

export interface CreateNoticeCommentInput {
  id: string;
  content: string;
  parentId?: string;
}
export interface CreateNoticeCommentOutput {
  id: string;
  parentId: string | null;
  author: {
    id: string | null;
    name: string;
    avatarUrl: string | null;
    isAdmin: boolean;
  };
  content: string;
  createdAt: string;
  mine: boolean;
}
export function createNoticeComment(input: CreateNoticeCommentInput): Promise<CreateNoticeCommentOutput> {
  const { id, ...rest } = input;
  return api.post<CreateNoticeCommentOutput>(`/api/public/notices/${encodeURIComponent(String(id))}/comments`, rest);
}

export interface DeleteAccountInput {
  confirm: "EXCLUIR";
}
export interface DeleteAccountOutput {
  ok: true | "__unknown__";
}
/** Closes the caller's own account for good; their history stays without their name. */
export function deleteAccount(input: DeleteAccountInput): Promise<DeleteAccountOutput> {
  return api.post<DeleteAccountOutput>(`/api/public/account`, input).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as DeleteAccountOutput);
}

export interface DeleteForumReplyInput {
  id: string;
}
export interface DeleteForumReplyOutput {
  ok: true | "__unknown__";
}
export function deleteForumReply(input: DeleteForumReplyInput): Promise<DeleteForumReplyOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteForumReplyOutput>(`/api/public/forum-replies/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as DeleteForumReplyOutput);
}

export interface DeleteForumTopicInput {
  id: string;
}
export interface DeleteForumTopicOutput {
  ok: true | "__unknown__";
}
export function deleteForumTopic(input: DeleteForumTopicInput): Promise<DeleteForumTopicOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteForumTopicOutput>(`/api/public/forum/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as DeleteForumTopicOutput);
}

export interface DeleteLiderAiConversationInput {
  id: string;
}
export interface DeleteLiderAiConversationOutput {
  deleted: boolean;
}
/** Deletes one saved LíderAI conversation of the caller and its messages. */
export function deleteLiderAiConversation(input: DeleteLiderAiConversationInput): Promise<DeleteLiderAiConversationOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteLiderAiConversationOutput>(`/api/public/lider-ai-conversations/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface DeleteNoticeCommentInput {
  id: string;
}
export interface DeleteNoticeCommentOutput {
  ok: true | "__unknown__";
}
export function deleteNoticeComment(input: DeleteNoticeCommentInput): Promise<DeleteNoticeCommentOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteNoticeCommentOutput>(`/api/public/notice-comments/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as DeleteNoticeCommentOutput);
}

export interface GetClimateOutput {
  weekStart: string;
  blocked: ("admin" | "no_class" | "__unknown__") | null;
  current: {
    id: string;
    weekStart: string;
    moodScore: number;
    comment: string | null;
    createdAt: string;
  } | null;
  history: {
    id: string;
    weekStart: string;
    moodScore: number;
    comment: string | null;
    createdAt: string;
  }[];
}
export function getClimate(): Promise<GetClimateOutput> {
  return api.get<GetClimateOutput>(`/api/public/climate`).then((data) => _knownEnums(data, {"props":{"blocked":{"anyOf":{"string":{"enum":["admin","no_class"]}}}}}) as GetClimateOutput);
}

export interface GetClimateResultsInput {
  weekStart?: string;
}
export interface GetClimateResultsOutput {
  weekStart: string;
  currentWeekStart: string;
  total: number;
  average: number | null;
  previousAverage: number | null;
  distribution: {
    score: number;
    count: number;
  }[];
  alerts: number;
  insights: string[];
  classes: {
    name: string;
    count: number;
    average: number;
    delta: number | null;
    responses: {
      id: string;
      author: string;
      moodScore: number;
      comment: string | null;
      createdAt: string;
    }[];
  }[];
}
/** One week of Clima de Turma answers from every class, for the coordination. */
export function getClimateResults(input: GetClimateResultsInput = {}): Promise<GetClimateResultsOutput> {
  return api.get<GetClimateResultsOutput>(`/api/public/climate-results` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetForumTopicInput {
  id: string;
}
export interface GetForumTopicOutput {
  id: string;
  title: string;
  excerpt: string;
  imageUrl: string | null;
  author: {
    id: string | null;
    name: string;
    avatarUrl: string | null;
    isAdmin: boolean;
  };
  categoryId: string | null;
  isPinned: boolean;
  replyCount: number;
  createdAt: string;
  mine: boolean;
  content: string;
  poll: {
    id: string;
    label: string;
    votes: number;
    voted: boolean;
  }[];
  replies: {
    id: string;
    parentId: string | null;
    author: {
      id: string | null;
      name: string;
      avatarUrl: string | null;
      isAdmin: boolean;
    };
    content: string;
    createdAt: string;
    mine: boolean;
    imageUrl: string | null;
    likeCount: number;
    liked: boolean;
  }[];
}
export function getForumTopic(input: GetForumTopicInput): Promise<GetForumTopicOutput> {
  const { id, ...rest } = input;
  return api.get<GetForumTopicOutput>(`/api/public/forum/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetHomeOutput {
  banners: {
    id: string;
    title: string | null;
    mediaUrl: string;
    isVideo: boolean;
    buttonText: string | null;
    buttonUrl: string | null;
    highlightColor: string;
    category: string | null;
  }[];
  notices: {
    id: string;
    title: string;
    excerpt: string;
    imageUrl: string | null;
    authorName: string;
    isPinned: boolean;
    isArticle: boolean;
    requiresRelay: boolean;
    read: boolean;
    createdAt: string;
  }[];
  events: {
    id: string;
    title: string;
    date: string;
    time: string | null;
    description: string | null;
  }[];
  liveTitle: string | null;
  climatePending: boolean;
  xp: {
    total: number;
    level: number;
  } | null;
  releasedResultIds: string[];
}
export function getHome(): Promise<GetHomeOutput> {
  return api.get<GetHomeOutput>(`/api/public/home`);
}

export interface GetLiderAiConversationInput {
  id: string;
}
export interface GetLiderAiConversationOutput {
  id: string;
  title: string;
  messages: {
    id: string;
    role: "user" | "assistant" | "__unknown__";
    content: string;
  }[];
}
/** One saved LíderAI conversation of the caller, with its messages in order. */
export function getLiderAiConversation(input: GetLiderAiConversationInput): Promise<GetLiderAiConversationOutput> {
  const { id, ...rest } = input;
  return api.get<GetLiderAiConversationOutput>(`/api/public/lider-ai-conversations/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"messages":{"items":{"props":{"role":{"enum":["user","assistant"]}}}}}}) as GetLiderAiConversationOutput);
}

export interface GetLinksOutput {
  resetPasswordUrl: string;
  privacyUrl: string;
  termsUrl: string;
}
export function getLinks(): Promise<GetLinksOutput> {
  return api.get<GetLinksOutput>(`/api/public/links`);
}

export interface GetLiveOutput {
  stream: {
    id: string;
    title: string;
    description: string | null;
    url: string;
    platform: string;
  } | null;
}
export function getLive(): Promise<GetLiveOutput> {
  return api.get<GetLiveOutput>(`/api/public/live`);
}

export interface GetMeOutput {
  userId: string;
  fullName: string;
  className: string | null;
  avatarUrl: string | null;
  isAdmin: boolean;
  hasReleasedResults: boolean;
}
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`);
}

export interface GetMyResultsOutput {
  surveys: {
    id: string;
    title: string;
    bimester: number | null;
    responses: number;
    avgGeneral: number;
    avgCommunication: number;
    pctEnvironment: number;
    pctInformed: number;
    pctSpace: number;
    comments: string[];
  }[];
}
/** The caller's released survey results, averaged as on the website. */
export function getMyResults(): Promise<GetMyResultsOutput> {
  return api.get<GetMyResultsOutput>(`/api/public/results`);
}

export interface GetNoticeInput {
  id: string;
}
export interface GetNoticeOutput {
  id: string;
  title: string;
  excerpt: string;
  imageUrl: string | null;
  authorName: string;
  isPinned: boolean;
  isArticle: boolean;
  requiresRelay: boolean;
  read: boolean;
  createdAt: string;
  content: string;
  buttons: {
    label: string;
    url: string;
  }[];
  relayed: boolean;
  relayCount: number;
  comments: {
    id: string;
    parentId: string | null;
    author: {
      id: string | null;
      name: string;
      avatarUrl: string | null;
      isAdmin: boolean;
    };
    content: string;
    createdAt: string;
    mine: boolean;
  }[];
}
export function getNotice(input: GetNoticeInput): Promise<GetNoticeOutput> {
  const { id, ...rest } = input;
  return api.get<GetNoticeOutput>(`/api/public/notices/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListBlockedUsersOutput {
  users: {
    id: string;
    name: string;
    avatarUrl: string | null;
  }[];
}
export function listBlockedUsers(): Promise<ListBlockedUsersOutput> {
  return api.get<ListBlockedUsersOutput>(`/api/public/blocks`);
}

export interface ListForumTopicsInput {
  categoryId?: string;
  before?: string;
}
export interface ListForumTopicsOutput {
  categories: {
    id: string;
    name: string;
    color: string | null;
  }[];
  topics: {
    id: string;
    title: string;
    excerpt: string;
    imageUrl: string | null;
    author: {
      id: string | null;
      name: string;
      avatarUrl: string | null;
      isAdmin: boolean;
    };
    categoryId: string | null;
    isPinned: boolean;
    replyCount: number;
    createdAt: string;
    mine: boolean;
  }[];
  nextBefore: string | null;
}
export function listForumTopics(input: ListForumTopicsInput = {}): Promise<ListForumTopicsOutput> {
  return api.get<ListForumTopicsOutput>(`/api/public/forum` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListLiderAiConversationsOutput {
  conversations: {
    id: string;
    title: string;
    lastMessageAt: string;
  }[];
}
/** The caller's saved LíderAI conversations, most recent first (the latest 100). */
export function listLiderAiConversations(): Promise<ListLiderAiConversationsOutput> {
  return api.get<ListLiderAiConversationsOutput>(`/api/public/lider-ai-conversations`);
}

export interface ListMaterialsOutput {
  materials: {
    id: string;
    title: string;
    category: string;
    url: string | null;
    createdAt: string;
  }[];
}
export function listMaterials(): Promise<ListMaterialsOutput> {
  return api.get<ListMaterialsOutput>(`/api/public/materials`);
}

export interface ListNoticesOutput {
  notices: {
    id: string;
    title: string;
    excerpt: string;
    imageUrl: string | null;
    authorName: string;
    isPinned: boolean;
    isArticle: boolean;
    requiresRelay: boolean;
    read: boolean;
    createdAt: string;
  }[];
}
export function listNotices(): Promise<ListNoticesOutput> {
  return api.get<ListNoticesOutput>(`/api/public/notices`);
}

export interface ListReportsOutput {
  reports: {
    id: string;
    kind: string;
    authorName: string | null;
    excerpt: string | null;
    reason: string | null;
    createdAt: string;
  }[];
}
/** Open reports, for the coordination only. */
export function listReports(): Promise<ListReportsOutput> {
  return api.get<ListReportsOutput>(`/api/public/reports`);
}

export interface ListVideoPlaylistsOutput {
  playlists: {
    id: string;
    title: string;
    description: string | null;
    coverUrl: string | null;
    lessons: {
      id: string;
      title: string;
      description: string | null;
      videoUrl: string;
      thumbnailUrl: string | null;
      durationSeconds: number | null;
      xpReward: number;
      extraMaterialUrl: string | null;
      completed: boolean;
    }[];
  }[];
}
export function listVideoPlaylists(): Promise<ListVideoPlaylistsOutput> {
  return api.get<ListVideoPlaylistsOutput>(`/api/public/videos`);
}

export interface RegisterPushDeviceInput {
  token: string;
  platform: "ios" | "android";
}
export interface RegisterPushDeviceOutput {
  ok: true | "__unknown__";
}
/** Saves this phone's notification address under the caller's account. */
export function registerPushDevice(input: RegisterPushDeviceInput): Promise<RegisterPushDeviceOutput> {
  return api.post<RegisterPushDeviceOutput>(`/api/public/push-devices`, input).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as RegisterPushDeviceOutput);
}

export interface RelayNoticeInput {
  id: string;
}
export interface RelayNoticeOutput {
  relayed: true | "__unknown__";
  relayCount: number;
}
/** Records that the caller passed the notice on to their class. */
export function relayNotice(input: RelayNoticeInput): Promise<RelayNoticeOutput> {
  const { id, ...rest } = input;
  return api.post<RelayNoticeOutput>(`/api/public/notices/${encodeURIComponent(String(id))}/relay`, rest).then((data) => _knownEnums(data, {"props":{"relayed":{"enum":[true]}}}) as RelayNoticeOutput);
}

export interface ReportContentInput {
  kind: "forum_topic" | "forum_reply" | "notice_comment";
  targetId: string;
  reason?: string;
}
export interface ReportContentOutput {
  ok: true | "__unknown__";
}
export function reportContent(input: ReportContentInput): Promise<ReportContentOutput> {
  return api.post<ReportContentOutput>(`/api/public/reports`, input).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as ReportContentOutput);
}

export interface ResolveReportInput {
  id: string;
  removeContent: boolean;
}
export interface ResolveReportOutput {
  ok: true | "__unknown__";
}
/** Closes a report; with removeContent the reported post or comment is deleted too. Coordination only. */
export function resolveReport(input: ResolveReportInput): Promise<ResolveReportOutput> {
  const { id, ...rest } = input;
  return api.post<ResolveReportOutput>(`/api/public/reports/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as ResolveReportOutput);
}

export interface SubmitClimateInput {
  moodScore: number;
  comment?: string;
}
export interface SubmitClimateOutput {
  id: string;
  weekStart: string;
  moodScore: number;
  comment: string | null;
  createdAt: string;
}
export function submitClimate(input: SubmitClimateInput): Promise<SubmitClimateOutput> {
  return api.post<SubmitClimateOutput>(`/api/public/climate`, input);
}

export interface SummarizeClimateInput {
  weekStart?: string;
}
export interface SummarizeClimateOutput {
  summary: {
    resumo: string;
    temas: string[];
    pontosAtencao: string[];
    acoes: string[];
  } | null;
}
/** Writes a summary of the comments leaders left in one week of Clima de Turma, for the coordination. */
export function summarizeClimate(input: SummarizeClimateInput = {}): Promise<SummarizeClimateOutput> {
  return api.post<SummarizeClimateOutput>(`/api/public/climate-summary`, input);
}

export interface ToggleReplyLikeInput {
  id: string;
}
export interface ToggleReplyLikeOutput {
  liked: boolean;
}
export function toggleReplyLike(input: ToggleReplyLikeInput): Promise<ToggleReplyLikeOutput> {
  const { id, ...rest } = input;
  return api.post<ToggleReplyLikeOutput>(`/api/public/forum-replies/${encodeURIComponent(String(id))}/like`, rest);
}

export interface UnblockUserInput {
  userId: string;
}
export interface UnblockUserOutput {
  ok: true | "__unknown__";
}
export function unblockUser(input: UnblockUserInput): Promise<UnblockUserOutput> {
  const { userId, ...rest } = input;
  return api.delete<UnblockUserOutput>(`/api/public/blocks/${encodeURIComponent(String(userId))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as UnblockUserOutput);
}

export interface UnregisterPushDeviceInput {
  token: string;
}
export interface UnregisterPushDeviceOutput {
  ok: true | "__unknown__";
}
/** Stops notifications to this phone for the caller's account, as on sign-out. */
export function unregisterPushDevice(input: UnregisterPushDeviceInput): Promise<UnregisterPushDeviceOutput> {
  return api.delete<UnregisterPushDeviceOutput>(`/api/public/push-devices` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"ok":{"enum":[true]}}}) as UnregisterPushDeviceOutput);
}

export interface VoteForumPollInput {
  id: string;
  optionId: string;
}
export interface VoteForumPollOutput {
  voted: boolean;
}
/** Votes for a poll option, or takes the vote back when the caller already chose it. */
export function voteForumPoll(input: VoteForumPollInput): Promise<VoteForumPollOutput> {
  const { id, ...rest } = input;
  return api.post<VoteForumPollOutput>(`/api/public/forum/${encodeURIComponent(String(id))}/vote`, rest);
}
