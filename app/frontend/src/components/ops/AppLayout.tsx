import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Building2, LogOut, Lock, Menu, RotateCcw, UserRound, X } from 'lucide-react';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { navGroups, navItemOf } from '@/components/ops/nav';
import { useOps } from '@/store/ops';
import { useAuth } from '@/store/auth';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { can } = useOps();
  const groups = navGroups.map((g) => ({ ...g, items: g.items.filter((i) => can(i.path)) })).filter((g) => g.items.length);
  return (
    <nav aria-label="主导航" className="flex h-full flex-col bg-charcoal text-white">
      <Link to="/" onClick={onNavigate} className="flex items-center gap-2 px-5 py-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary font-mono text-sm font-bold text-primary-foreground">O</span>
        <span className="text-[15px] font-bold tracking-tight">运维一体化平台</span>
      </Link>
      <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
        {groups.map((g) => (
          <div key={g.key}>
            <p className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-[0.1em] text-white/50">{g.label}</p>
            <ul className="space-y-0.5">
              {g.items.map((it) => (
                <li key={it.path}>
                  <NavLink
                    to={it.path}
                    end={it.path === '/'}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'flex h-9 items-center gap-2.5 rounded-xl px-2.5 text-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        isActive ? 'bg-primary font-medium text-primary-foreground' : 'text-white/75 hover:bg-white/10 hover:text-white',
                      )
                    }
                  >
                    <it.icon className="h-4 w-4 shrink-0" aria-hidden />
                    {it.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}

function NoAccess({ label }: { label: string }) {
  const { role } = useOps();
  return (
    <div className="grid place-items-center rounded-2xl border border-border bg-card py-24 text-center shadow-sm">
      <Lock className="h-8 w-8 text-muted-foreground" aria-hidden />
      <h1 className="mt-3 text-xl font-bold">无权访问「{label}」</h1>
      <p className="mt-1 text-sm text-muted-foreground">当前角色「{role.name}」未被授予该功能权限，请联系管理员在角色管理中开通。</p>
      <Link to="/" className="mt-4 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/85">返回客户工作台</Link>
    </div>
  );
}

export default function AppLayout() {
  const { state, customer, visibleCustomers, setCustomerId, listAll, reset, account, role, setAccountId, can } = useOps();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const openAlerts = listAll('alerts').filter((a) => a.status !== '已恢复').length;
  const crumb = navItemOf(location.pathname);
  const allowed = !crumb || can(crumb.path);
  const active = state.accounts.filter((a) => a.status === '启用');

  return (
    <div className="min-h-screen bg-muted/40">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] lg:block"><Sidebar /></aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button aria-label="关闭菜单" className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-[260px]">
            <Sidebar onNavigate={() => setOpen(false)} />
            <button aria-label="关闭菜单" onClick={() => setOpen(false)} className="absolute right-3 top-5 text-white"><X className="h-5 w-5" /></button>
          </aside>
        </div>
      )}
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-background/95 px-4 backdrop-blur md:px-6">
          <Button variant="ghost" size="icon" aria-label="打开菜单" className="lg:hidden" onClick={() => setOpen(true)}><Menu className="h-5 w-5" /></Button>
          <div className="hidden text-sm text-muted-foreground xl:block">
            {crumb ? <>{crumb.group} <span className="mx-1">/</span> <span className="text-foreground">{crumb.label}</span></> : '运维一体化平台'}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-border bg-card pl-3">
              <Building2 className="h-4 w-4 text-muted-foreground" aria-hidden />
              <span className="hidden text-xs text-muted-foreground md:inline">当前客户</span>
              <Select value={customer.id} onValueChange={(v) => { setCustomerId(v); toast.success(`已切换至 ${state.customers.find((c) => c.id === v)?.name}`); }}>
                <SelectTrigger aria-label="切换客户" className="h-9 w-[150px] border-0 bg-primary/70 font-medium shadow-none sm:w-[190px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {visibleCustomers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} · {c.region}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-card pl-3">
              <UserRound className="h-4 w-4 text-muted-foreground" aria-hidden />
              <Select value={account.id} onValueChange={(v) => { setAccountId(v); const a = state.accounts.find((x) => x.id === v); toast.success(`已切换为 ${a?.name}（${state.roles.find((r) => r.id === a?.roleId)?.name}）`); }}>
                <SelectTrigger aria-label="切换登录身份" className="h-9 w-[150px] border-0 shadow-none sm:w-[190px]">
                  <span className="truncate text-left"><span className="font-medium">{account.name}</span><span className="ml-1 text-xs text-muted-foreground">{role.name}</span></span>
                </SelectTrigger>
                <SelectContent>
                  {state.roles.map((r) => {
                    const users = active.filter((a) => a.roleId === r.id);
                    return users.length ? (
                      <SelectGroup key={r.id}>
                        <SelectLabel>{r.name}</SelectLabel>
                        {users.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                      </SelectGroup>
                    ) : null;
                  })}
                </SelectContent>
              </Select>
            </div>
            {can('/incident/alerts') && (
              <Link to="/incident/alerts" aria-label={`未恢复告警 ${openAlerts} 条`} className="relative grid h-9 w-9 place-items-center rounded-xl hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Bell className="h-5 w-5" />
                {openAlerts > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 font-mono text-[10px] text-white">{openAlerts}</span>}
              </Link>
            )}
            {user && <span className="hidden text-xs text-muted-foreground xl:inline">{user.name}</span>}
            <Button variant="ghost" size="icon" aria-label="重置演示数据" title="重置演示数据" onClick={() => { reset(); toast.success('演示数据已重置'); }}><RotateCcw className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" aria-label="退出登录" title="退出登录" onClick={() => { void logout().then(() => navigate('/login')); }}><LogOut className="h-4 w-4" /></Button>
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] p-4 md:p-6">
          {allowed ? <Outlet /> : <NoAccess label={crumb?.label ?? ''} />}
        </main>
      </div>
    </div>
  );
}
