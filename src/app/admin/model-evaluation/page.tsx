'use client';

import React, { useState } from 'react';
import { BarChart2, Activity, Zap, Shield, CheckCircle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner, LoadingSpinner } from '@/components/ui/Feedback';
import { StatCard, Card, CardHeader, CardBody } from '@/components/ui/Card';
import { Select } from '@/components/ui/Input';
import { StatusBadge } from '@/components/ui/Badge';
import { useAppState } from '@/lib/store';

export default function ModelEvaluationPage() {
  const { models } = useAppState();
  const [selectedModelId, setSelectedModelId] = useState(models[0]?.id || 'mod-001');

  const current = models.find((m) => m.id === selectedModelId) || models[0];

  if (!current) {
    return (
      <AppShell>
        <PageHeader
          title="Model Benchmark & Evaluation Metrics"
          subtitle="Validation metrics, precision/recall curves, false-positive containment, and inference latencies."
        />
        <LoadingSpinner message="Loading model evaluation telemetry from backend..." />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        title="Model Benchmark & Evaluation Metrics"
        subtitle="Validation metrics, precision/recall curves, false-positive containment, and inference latencies."
      />

      <div className="mb-6">
        <DemoBanner message="Evaluation Integrity: All metrics are computed against curated benchmark validation sets in demonstration mode." />
      </div>

      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <span className="text-xs text-text-muted">Target Evaluation Model:</span>
          <Select
            value={selectedModelId}
            onChange={(e) => setSelectedModelId(e.target.value)}
            options={models.map((m) => ({ value: m.id, label: `${m.name} (${m.version})` }))}
            className="h-9 text-xs w-72"
          />
        </div>
        <StatusBadge status={current.deploymentStatus} />
      </div>

      {/* Metric Cards for Selected Model */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="F1-Score Benchmark"
          value={`${(current.f1Score * 100).toFixed(2)}%`}
          icon={<BarChart2 size={20} />}
          color="low"
          trend="Validation test split"
          trendUp={true}
        />
        <StatCard
          label="Precision"
          value={`${(current.precision * 100).toFixed(2)}%`}
          icon={<Shield size={20} />}
          color="primary"
          trend="True threat accuracy"
          trendUp={true}
        />
        <StatCard
          label="Recall Sensitivity"
          value={`${(current.recall * 100).toFixed(2)}%`}
          icon={<Activity size={20} />}
          color="secondary"
          trend="Threat detection rate"
          trendUp={true}
        />
        <StatCard
          label="False Positive Rate"
          value={`${(current.falsePositiveRate * 100).toFixed(2)}%`}
          icon={<CheckCircle size={20} />}
          color="low"
          trend="Low over-detection"
          trendUp={true}
        />
      </div>

      {/* Model Benchmark Table */}
      <Card>
        <CardHeader>
          <h3 className="text-sm font-semibold text-text-primary">Multi-Model Comparative Evaluation Matrix</h3>
          <p className="text-xs text-text-muted">Direct side-by-side comparison across all active inspection engines</p>
        </CardHeader>
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-raised text-text-muted border-b border-border-glass">
                <tr>
                  <th className="py-3 px-4 font-medium">Model Name</th>
                  <th className="py-3 px-4 font-medium">Domain Category</th>
                  <th className="py-3 px-4 font-medium">F1-Score</th>
                  <th className="py-3 px-4 font-medium">Precision</th>
                  <th className="py-3 px-4 font-medium">Recall</th>
                  <th className="py-3 px-4 font-medium">FP Rate</th>
                  <th className="py-3 px-4 font-medium">Latency</th>
                  <th className="py-3 px-4 font-medium">Evaluation Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {models.map((m) => (
                  <tr key={m.id} className="hover:bg-surface-raised/40 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-text-primary">{m.name}</p>
                      <p className="font-mono text-[10px] text-text-muted">{m.version}</p>
                    </td>
                    <td className="py-3 px-4 text-secondary uppercase font-mono text-[11px]">{m.category}</td>
                    <td className="py-3 px-4 font-mono font-bold text-risk-low">{(m.f1Score * 100).toFixed(1)}%</td>
                    <td className="py-3 px-4 font-mono font-medium text-text-primary">{(m.precision * 100).toFixed(1)}%</td>
                    <td className="py-3 px-4 font-mono font-medium text-text-primary">{(m.recall * 100).toFixed(1)}%</td>
                    <td className="py-3 px-4 font-mono text-risk-low">{(m.falsePositiveRate * 100).toFixed(2)}%</td>
                    <td className="py-3 px-4 font-mono text-text-muted">{m.avgLatencyMs} ms</td>
                    <td className="py-3 px-4 text-text-muted">{m.evaluationDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </AppShell>
  );
}

