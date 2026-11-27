import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, ChevronRight, History, MessageSquarePlus, Send, Sparkles, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader, Panel, StatusBadge } from '@/components/ops/common';
import { get, post } from '@/lib/http';
import { cn } from '@/lib/utils';

type Alert = { id: string; title: string; level: string; status: string; owner: string; customerId: string };
type MetricPoint = { time: string; cpu: number; mem: number; disk: number };
type AgentAction = { label: string; action: string; alertId: string };
type Payload = {
  intent?: string;
  data?: {
    alerts?: Alert[];
    stats?: { total: number; open: number; byLevel: Record<string, number> };
    target?: { id: string; name: string; datasource: string };
    points?: MetricPoint[];
    logs?: { id: number; level: string; time: string; content: string }[];
    events?: { id: number; time: string; eventType: string; appCode: string; content: string }[];
  };
  actions?: AgentAction[];
  suggestions?: string[];
};
type ChatMessage = { id: string | number; role: 'user' | 'assistant'; content: string; time?: string; payload?: Payload };
type Conversation = { id: string; title: string; createdAt: string; messageCount: number };

const INTENT_LABEL: Record<string, string> = {
  ALERT: '告警查询', METRIC: '指标查询', LOG: '日志检索', EVENT: '事件查询',
  SUMMARY: '态势汇总', ACTION: '处置执行', GENERAL: '能力问答',
};

export default function Agent() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [targetCount, setTargetCount] = useState<number | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Promise.allSettled([
      get<string[]>('/api/agent/suggestions'),
      get<Conversation[]>('/api/agent/conversations'),
      get<{ id: string }[]>('/api/obs/targets'),
    ]).then(([s, c, t]) => {
      if (s.status === 'fulfilled') setSuggestions(s.value);
      if (c.status === 'fulfilled') setConversations(c.value);
      if (t.status === 'fulfilled') setTargetCount(t.value.length);
    });
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy]);

  const refreshConversations = () => {
    get<Conversation[]>('/api/agent/conversations').then(setConversations).catch(() => undefined);
  };

  const send = async (question: string) => {
    const q = question.trim();
    if (!q || busy) return;
    setInput('');
    setBusy(true);
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', content: q }]);
    try {
      const data = await post<{
        conversationId: string; messageId: number; intent: string; answer: string;
        data: Payload['data']; actions: AgentAction[]; suggestions: string[];
      }>('/api/agent/chat', { question: q, conversationId });
      setConversationId(data.conversationId);
      setMessages((prev) => [...prev, {
        id: data.messageId, role: 'assistant', content: data.answer,
        payload: { intent: data.intent, data: data.data, actions: data.actions, suggestions: data.suggestions },
      }]);
      refreshConversations();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Agent 请求失败');
    } finally {
      setBusy(false);
    }
  };

  const openConversation = async (id: string) => {
    try {
      const rows = await get<ChatMessage[]>(`/api/agent/conversations/${id}/messages`);
      setMessages(rows);
      setConversationId(id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '加载会话失败');
    }
  };

  const newChat = () => {
    setMessages([]); setConversationId(null); setInput('');
  };

  const execute = async (a: AgentAction) => {
    try {
      const data = await post<{ message: string }>('/api/agent/actions/execute', { alertId: a.alertId, action: a.action });
      toast.success(data.message);
      setMessages((prev) => prev.map((m) => ({
        ...m,
        payload: m.payload ? { ...m.payload, actions: m.payload.actions?.filter((x) => x.alertId !== a.alertId) } : m.payload,
      })));
      setMessages((prev) => [...prev, { id: `sys-${Date.now()}`, role: 'assistant', content: `已执行：${data.message}`, payload: { intent: 'ACTION' } }]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '处置失败');
    }
  };

  const submit = (e: FormEvent) => { e.preventDefault(); void send(input); };

  return (
    <div>
      <PageHeader eyebrow="智能助手" title="运维 Agent" desc="面向监控告警与可观测中心的交互式助手：自然语言查询、数据聚合与告警处置，全过程持久化。"
        actions={<StatusBadge value={busy ? '处理中' : 'ONLINE'} tone={busy ? 'amber' : 'green'} />} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_310px]">
        <Panel className="flex min-h-[640px] flex-col overflow-hidden p-0">
          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center px-4 py-16 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary"><Bot className="h-6 w-6 text-primary-foreground" /></span>
                <h2 className="mt-4 text-lg font-semibold">有什么可以帮您？</h2>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">试试询问当前告警、系统指标、错误日志或生成态势汇总。</p>
                <div className="mt-6 flex max-w-xl flex-wrap justify-center gap-2">
                  {(suggestions.length ? suggestions.slice(0, 3) : ['当前有哪些未恢复的严重告警？', '查看核心账务系统最近的 CPU 和内存指标']).map((s) => (
                    <button key={s} type="button" onClick={() => void send(s)}
                      className="rounded-full border border-border bg-card px-3 py-2 text-xs transition-colors duration-200 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{s}</button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m) => (
              <div key={m.id} className={cn('flex gap-3', m.role === 'user' && 'flex-row-reverse')}>
                <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-lg', m.role === 'user' ? 'bg-muted' : 'bg-charcoal')}>
                  {m.role === 'user' ? <UserRound className="h-4 w-4" /> : <Bot className="h-4 w-4 text-primary" />}
                </span>
                <div className={cn('max-w-[86%] min-w-0', m.role === 'user' && 'text-right')}>
                  <div className={cn('inline-block rounded-2xl px-4 py-3 text-left text-sm leading-relaxed',
                    m.role === 'user' ? 'bg-charcoal text-white' : 'border border-border bg-card shadow-sm')}>
                    <p className="whitespace-pre-wrap">{m.content}</p>
                    <AgentPayload payload={m.payload} onAction={execute} onSuggest={(s) => void send(s)} />
                  </div>
                  {m.payload?.intent && <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {INTENT_LABEL[m.payload.intent] ?? m.payload.intent}
                  </p>}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex gap-3"><span className="grid h-8 w-8 place-items-center rounded-lg bg-charcoal"><Bot className="h-4 w-4 text-primary" /></span>
                <div className="rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">正在查询告警与可观测数据…</div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-border bg-card/60 p-4">
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
              {(suggestions.length ? suggestions : []).slice(0, 5).map((s) => (
                <button key={s} type="button" onClick={() => void send(s)}
                  className="shrink-0 rounded-full bg-muted px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground">{s}</button>
              ))}
            </div>
            <form onSubmit={submit} className="flex items-center gap-2">
              <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="向 Agent 提问，例如：列出未恢复的 P1 告警"
                aria-label="向 Agent 提问" className="h-11 flex-1" />
              <Button type="submit" disabled={busy || !input.trim()} className="h-11 px-4" aria-label="发送消息">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title="会话历史" extra={<Button variant="ghost" size="sm" onClick={newChat} aria-label="新建会话"><MessageSquarePlus className="h-4 w-4" /></Button>}>
            {conversations.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">暂无历史会话</p>}
            <ul className="space-y-1">
              {conversations.slice(0, 8).map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => void openConversation(c.id)}
                    className={cn('flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors duration-200 hover:bg-muted',
                      conversationId === c.id && 'bg-muted')}>
                    <History className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{c.title}</span>
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Agent 能力">
            <ul className="space-y-3 text-sm">
              {[
                ['告警查询', '级别/状态筛选、统计与收敛次数'],
                ['可观测联动', '指标、链路、日志、事件聚合'],
                ['处置动作', '认领、处理、恢复（写库并审计）'],
              ].map(([k, v]) => (
                <li key={k} className="flex gap-3">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <div><p className="font-medium">{k}</p><p className="text-xs text-muted-foreground">{v}</p></div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="数据源状态">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">可观测数据源</span>
              <span className="font-mono text-lg font-bold">{targetCount ?? '—'}</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Metric / Trace / Log / Event 由 ops-observability 聚合，Agent 通过工具调用读取。</p>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function AgentPayload({ payload, onAction, onSuggest }: {
  payload?: Payload;
  onAction: (a: AgentAction) => void;
  onSuggest: (question: string) => void;
}) {
  if (!payload) return null;
  const data = payload.data;
  return (
    <div className="mt-3 space-y-3">
      {data?.stats && (
        <div className="flex flex-wrap gap-3 rounded-xl bg-muted/70 p-3 text-xs">
          <span>告警 <b className="font-mono">{data.stats.total}</b></span>
          <span>未恢复 <b className="font-mono text-red-600">{data.stats.open}</b></span>
          {Object.entries(data.stats.byLevel).map(([k, v]) => <span key={k}>{k} <b className="font-mono">{v}</b></span>)}
        </div>
      )}
      {data?.points && data.points.length > 0 && (
        <div className="h-44 rounded-xl border border-border bg-background p-3">
          <p className="mb-1 text-xs font-medium">{data.target?.name ?? '指标'} · 近 24 点</p>
          <ResponsiveContainer width="100%" height="85%">
            <LineChart data={data.points}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E2DE" />
              <XAxis dataKey="time" tick={{ fontSize: 9, fill: '#8A8880' }} tickFormatter={(v: string) => v.slice(11, 16)} />
              <YAxis tick={{ fontSize: 9, fill: '#8A8880' }} />
              <Tooltip contentStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="cpu" name="CPU%" stroke="#12120F" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="mem" name="内存%" stroke="#D97706" strokeWidth={1.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      {data?.alerts && data.alerts.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full text-xs">
            <tbody>
              {data.alerts.slice(0, 5).map((a) => (
                <tr key={a.id} className="border-b border-border/60 last:border-0">
                  <td className="whitespace-nowrap px-2 py-2 font-mono">{a.id}</td>
                  <td className="px-2 py-2"><StatusBadge value={a.level} /></td>
                  <td className="max-w-[180px] truncate px-2 py-2">{a.title}</td>
                  <td className="whitespace-nowrap px-2 py-2 text-muted-foreground">{a.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data?.logs && data.logs.length > 0 && (
        <div className="space-y-1 rounded-xl border border-border bg-background p-2 text-xs">
          {data.logs.slice(0, 3).map((l) => <p key={l.id} className="truncate"><b className="font-mono">{l.level}</b> {l.content}</p>)}
        </div>
      )}
      {data?.events && data.events.length > 0 && (
        <div className="space-y-1 rounded-xl border border-border bg-background p-2 text-xs">
          {data.events.slice(0, 4).map((e) => <p key={e.id} className="truncate"><b className="font-mono">{e.eventType}</b> {e.appCode}：{e.content}</p>)}
        </div>
      )}
      {payload.actions && payload.actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {payload.actions.map((a) => <Button key={a.alertId} size="sm" variant="outline" onClick={() => onAction(a)}>{a.label}</Button>)}
        </div>
      )}
      {payload.suggestions && payload.suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {payload.suggestions.map((s) => (
            <button key={s} type="button" onClick={() => onSuggest(s)}
              className="rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground hover:text-foreground">{s}</button>
          ))}
        </div>
      )}
    </div>
  );
}
