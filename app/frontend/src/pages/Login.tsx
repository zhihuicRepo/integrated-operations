import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, Eye, EyeOff, Lock, ShieldCheck, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/store/auth';

export default function Login() {
  const { login, register, user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [realName, setRealName] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [busy, setBusy] = useState(false);

  if (user) {
    return (
      <div className="grid min-h-screen place-items-center bg-muted/40 p-6">
        <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <p className="eyebrow">运维一体化平台</p>
          <h1 className="mt-2 text-xl font-bold">已登录：{user.name}</h1>
          <Button className="mt-5" onClick={() => navigate('/')}>进入工作台 <ArrowRight className="ml-1 h-4 w-4" /></Button>
        </div>
      </div>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'login') await login(username.trim(), password);
      else await register({ username: username.trim(), password, realName: realName.trim() || undefined });
      toast.success(mode === 'login' ? '登录成功' : '注册成功，已自动登录');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '操作失败');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[minmax(380px,44%)_1fr]">
      {/* 品牌面：深炭色，唯一强调色为黄色 */}
      <aside className="hidden flex-col justify-between bg-charcoal p-12 text-white lg:flex">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary font-mono text-lg font-bold text-primary-foreground">O</span>
            <span className="text-[17px] font-bold tracking-tight">运维一体化平台</span>
          </div>
          <p className="mt-16 text-[11px] font-medium uppercase tracking-[0.16em] text-white/50">Unified Operations</p>
          <h1 className="mt-3 max-w-md text-[34px] font-bold leading-[1.25] tracking-tight">
            一个平台，<br />掌控交付与运维全局。
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-white/60">
            以客户为载体，打通监控告警、故障应急、变更发布、服务响应与可观测中心。可信、冷静、专业。
          </p>
        </div>
        <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-8">
          {[
            { icon: Activity, k: '21', v: '微服务模块' },
            { icon: ShieldCheck, k: 'RBAC', v: '客户数据隔离' },
            { icon: Lock, k: 'JWT', v: '统一鉴权' },
          ].map(({ icon: Icon, k, v }) => (
            <div key={k}>
              <Icon className="h-4 w-4 text-primary" aria-hidden />
              <p className="mt-2 font-mono text-xl font-bold">{k}</p>
              <p className="mt-0.5 text-xs text-white/50">{v}</p>
            </div>
          ))}
        </div>
      </aside>

      {/* 表单面 */}
      <main className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 lg:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary font-mono font-bold text-primary-foreground">O</span>
          </div>
          <p className="eyebrow">Operations Console</p>
          <h2 className="mt-2 text-[26px] font-bold tracking-tight">{mode === 'login' ? '登录控制台' : '创建账号'}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === 'login' ? '使用您的账号进入运维一体化平台。' : '注册后即可访问工作台、告警与可观测中心。'}
          </p>

          <div className="mt-7 flex gap-1 rounded-xl border border-border bg-muted/40 p-1">
            {(['login', 'register'] as const).map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)}
                className={`h-9 flex-1 rounded-lg text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${mode === m ? 'bg-card shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                {m === 'login' ? '账号登录' : '注册新账号'}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="username">账号</Label>
              <div className="relative">
                <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input id="username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)}
                  placeholder="请输入账号" className="h-11 pl-9" required />
              </div>
            </div>
            {mode === 'register' && (
              <div className="space-y-2">
                <Label htmlFor="realName">姓名</Label>
                <Input id="realName" value={realName} onChange={(e) => setRealName(e.target.value)} placeholder="请输入姓名" className="h-11" />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input id="password" type={showPwd ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password} onChange={(e) => setPassword(e.target.value)} placeholder="请输入密码" className="h-11 pl-9 pr-11" required />
                <button type="button" onClick={() => setShowPwd((v) => !v)} aria-label={showPwd ? '隐藏密码' : '显示密码'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" disabled={busy} className="h-11 w-full text-sm font-semibold">
              {busy ? '请稍候…' : mode === 'login' ? '登录' : '注册并登录'}
              {!busy && <ArrowRight className="ml-2 h-4 w-4" aria-hidden />}
            </Button>
          </form>

          {mode === 'login' && (
            <button type="button" onClick={() => { setUsername('admin'); setPassword('admin'); }}
              className="mt-5 w-full rounded-xl border border-dashed border-border px-4 py-3 text-left text-xs text-muted-foreground transition-colors duration-200 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="font-medium text-foreground">演示账号</span>
              <span className="ml-2 font-mono">admin / admin</span>
              <span className="ml-2">点击自动填充</span>
            </button>
          )}
          <p className="mt-8 text-center text-[11px] text-muted-foreground">
            数据持久化于本地 SQLite · 生产环境由 ops-auth (OAuth2 + JWT) 提供认证
          </p>
        </div>
      </main>
    </div>
  );
}
