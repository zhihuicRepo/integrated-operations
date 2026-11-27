import { useEffect } from 'react';
import { OpsProvider, useOps } from '@/store/ops';
import { get } from '@/lib/http';
import type { Alert, Customer } from '@/lib/types';
import AppLayout from '@/components/ops/AppLayout';

/** 登录后从后端拉取告警与客户数据，保证页面展示与数据库一致。 */
function BackendSync() {
  const { syncFromBackend } = useOps();
  useEffect(() => {
    Promise.allSettled([
      get<Alert[]>('/api/incident/alerts'),
      get<{ id: string; name: string; short: string; region: Customer['region']; industry: string; tier: Customer['tier']; contact: string; phone: string; slaTarget: number; contractEnd: string }[]>('/api/system/customers'),
    ]).then(([alerts, customers]) => {
      syncFromBackend({
        alerts: alerts.status === 'fulfilled' ? alerts.value : undefined,
        customers: customers.status === 'fulfilled' ? customers.value : undefined,
      });
    });
  }, [syncFromBackend]);
  return null;
}

export default function Index() {
  return (
    <OpsProvider>
      <BackendSync />
      <AppLayout />
    </OpsProvider>
  );
}
