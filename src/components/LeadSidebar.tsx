'use client';

import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { User, Mail, Phone, Building2, DollarSign, Tag, TrendingUp } from 'lucide-react';

export interface LeadInfo {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  budget?: string | null;
  interests?: string | null;
  score: number;
  status: string;
}

interface LeadSidebarProps {
  lead: LeadInfo | null;
}

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  new: { label: 'New', color: 'bg-gray-100 text-gray-700' },
  qualified: { label: 'Qualified', color: 'bg-blue-100 text-blue-700' },
  hot: { label: 'Hot', color: 'bg-orange-100 text-orange-700' },
  converted: { label: 'Converted', color: 'bg-emerald-100 text-emerald-700' },
  lost: { label: 'Lost', color: 'bg-red-100 text-red-700' },
};

function ScoreCircle({ score }: { score: number }) {
  const getScoreColor = (s: number) => {
    if (s >= 80) return 'text-emerald-500';
    if (s >= 60) return 'text-orange-500';
    if (s >= 30) return 'text-blue-500';
    return 'text-gray-400';
  };

  const getProgressColor = (s: number) => {
    if (s >= 80) return '[&>div]:bg-emerald-500';
    if (s >= 60) return '[&>div]:bg-orange-500';
    if (s >= 30) return '[&>div]:bg-blue-500';
    return '[&>div]:bg-gray-400';
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={cn('text-3xl font-bold', getScoreColor(score))}>
        {score}
      </div>
      <div className="text-xs text-muted-foreground">Lead Score</div>
      <Progress value={score} className={cn('w-full h-2', getProgressColor(score))} />
    </div>
  );
}

export function LeadSidebar({ lead }: LeadSidebarProps) {
  if (!lead) {
    return (
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Lead Profile
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground text-center py-8">
            Start a conversation to see lead information here.
          </p>
        </CardContent>
      </Card>
    );
  }

  const statusConfig = STATUS_CONFIG[lead.status] || STATUS_CONFIG.new;
  const interests: string[] = lead.interests ? JSON.parse(lead.interests) : [];

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          Lead Profile
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Score */}
        <ScoreCircle score={lead.score} />

        {/* Status */}
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Status</span>
          <Badge className={cn('text-xs', statusConfig.color)}>
            {statusConfig.label}
          </Badge>
        </div>

        <Separator />

        {/* Contact Info */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <User className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
            <span className="text-sm truncate">{lead.name}</span>
          </div>

          {lead.email && (
            <div className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
              <span className="text-xs text-muted-foreground truncate">{lead.email}</span>
            </div>
          )}

          {lead.phone && (
            <div className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
              <span className="text-xs text-muted-foreground">{lead.phone}</span>
            </div>
          )}

          {lead.company && (
            <div className="flex items-center gap-2">
              <Building2 className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
              <span className="text-xs text-muted-foreground truncate">{lead.company}</span>
            </div>
          )}

          {lead.budget && (
            <div className="flex items-center gap-2">
              <DollarSign className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
              <span className="text-xs text-muted-foreground">{lead.budget}</span>
            </div>
          )}
        </div>

        {/* Interests */}
        {interests.length > 0 && (
          <>
            <Separator />
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Interests</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {interests.map((interest) => (
                  <Badge key={interest} variant="secondary" className="text-xs">
                    {interest}
                  </Badge>
                ))}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
