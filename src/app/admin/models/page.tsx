'use client';

import React, { useState } from 'react';
import { Zap, Activity, ShieldCheck, CheckCircle, Clock, Database } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader, DemoBanner } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardBody } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/Badge';
import { Dialog } from '@/components/ui/Dialog';
import { useAppState } from '@/lib/store';
import { ModelInfo } from '@/types';

export default function ModelsPage() {
  const { models } = useAppState();
  const [selectedModel, setSelectedModel] = useState<ModelInfo | null>(null);

  return (
    <AppShell>
      <PageHeader
        title="AI/ML Model Registry & Governance"
        subtitle="DeBERTa Transformer phishing classifiers, computer vision deepfake detectors, and PE entropy models."
      />

      <div className="mb-6">
        <DemoBanner message="Model Governance Prototype: Inspection models and evaluation metrics reflect baseline validation benchmark results in demonstration state." />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {models.map((mod) => (
          <Card
            key={mod.id}
            onClick={() => setSelectedModel(mod)}
            className="p-5 hover:border-primary/40 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs text-primary font-bold">{mod.version}</span>
                <StatusBadge status={mod.deploymentStatus} />
              </div>

              <h3 className="text-sm font-bold text-text-primary">{mod.name}</h3>
              <p className="text-xs text-text-muted mt-0.5">{mod.category}</p>
              <p className="text-xs text-text-secondary mt-3 line-clamp-2 leading-relaxed">{mod.notes}</p>
            </div>

            <div className="mt-4 pt-3 border-t border-border-glass grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded bg-surface-raised">
                <span className="text-[10px] text-text-muted uppercase block font-mono">F1-Score</span>
                <span className="font-bold font-mono text-risk-low">{(mod.f1Score * 100).toFixed(1)}%</span>
              </div>
              <div className="p-2 rounded bg-surface-raised">
                <span className="text-[10px] text-text-muted uppercase block font-mono">Precision</span>
                <span className="font-bold font-mono text-primary">{(mod.precision * 100).toFixed(1)}%</span>
              </div>
              <div className="p-2 rounded bg-surface-raised">
                <span className="text-[10px] text-text-muted uppercase block font-mono">Avg Latency</span>
                <span className="font-bold font-mono text-text-primary">{mod.avgLatencyMs} ms</span>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {selectedModel && (
        <Dialog
          open={!!selectedModel}
          onClose={() => setSelectedModel(null)}
          title={`Model Specifications: ${selectedModel.name}`}
          className="max-w-xl"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-surface border border-border-glass space-y-1.5">
              <div className="flex justify-between">
                <span className="text-text-muted">Model ID & Version:</span>
                <span className="font-mono text-primary font-semibold">{selectedModel.id} ({selectedModel.version})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Target Category:</span>
                <span className="text-text-primary font-medium">{selectedModel.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Deployment Tier:</span>
                <StatusBadge status={selectedModel.deploymentStatus} />
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Training Samples:</span>
                <span className="font-mono">{selectedModel.trainingSamples.toLocaleString()} samples</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 rounded-lg bg-surface-raised border border-border-subtle">
                <span className="text-[10px] uppercase font-mono text-text-muted block">Recall Rate</span>
                <span className="text-base font-bold font-mono text-text-primary">{(selectedModel.recall * 100).toFixed(2)}%</span>
              </div>
              <div className="p-3 rounded-lg bg-surface-raised border border-border-subtle">
                <span className="text-[10px] uppercase font-mono text-text-muted block">False Positive Rate</span>
                <span className="text-base font-bold font-mono text-risk-low">{(selectedModel.falsePositiveRate * 100).toFixed(2)}%</span>
              </div>
            </div>

            <div>
              <span className="font-semibold text-text-primary block mb-1">Architecture & Fine-Tuning Notes:</span>
              <p className="p-3 rounded-lg bg-surface-raised border border-border-subtle text-text-secondary leading-relaxed">
                {selectedModel.notes}
              </p>
            </div>

            <div className="flex justify-end pt-2 border-t border-border-glass">
              <Button size="sm" onClick={() => setSelectedModel(null)}>
                Close Dossier
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </AppShell>
  );
}

