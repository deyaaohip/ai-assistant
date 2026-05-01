'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Users,
  UserCheck,
  Flame,
  TrendingUp,
  Search,
  Filter,
  Mail,
  Phone,
  Building2,
  Tag,
  MessageSquare,
} from 'lucide-react';

interface Lead {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  budget?: string | null;
  interests?: string | null;
  score: number;
  status: string;
  source: string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { conversations: number };
  conversations?: Array<{
    id: string;
    role: string;
    content: string;
    createdAt: string;
  }>;
}

interface LeadStats {
  total: number;
  avgScore: number;
  byStatus: Record<string, number>;
}

const STATUS_CONFIG: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; className: string }> = {
  new: { label: 'New', variant: 'secondary', className: 'bg-gray-100 text-gray-700 hover:bg-gray-100' },
  qualified: { label: 'Qualified', variant: 'secondary', className: 'bg-blue-100 text-blue-700 hover:bg-blue-100' },
  hot: { label: 'Hot', variant: 'secondary', className: 'bg-orange-100 text-orange-700 hover:bg-orange-100' },
  converted: { label: 'Converted', variant: 'secondary', className: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100' },
  lost: { label: 'Lost', variant: 'destructive', className: '' },
};

export function Dashboard() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stats, setStats] = useState<LeadStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const fetchLeads = async (status: string, search: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status !== 'All') params.set('status', status);
      if (search) params.set('search', search);

      const res = await fetch(`/api/leads?${params.toString()}`);
      const data = await res.json();

      setLeads(data.leads || []);
      setStats(data.stats || null);
    } catch (err) {
      console.error('Failed to fetch leads:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads(statusFilter, searchQuery);
  }, [statusFilter, searchQuery]);

  const handleLeadClick = async (lead: Lead) => {
    try {
      const res = await fetch(`/api/leads/${lead.id}`);
      const data = await res.json();
      setSelectedLead(data.lead);
      setDialogOpen(true);
    } catch {
      console.error('Failed to fetch lead details');
    }
  };

  const conversionRate = stats
    ? stats.total > 0
      ? Math.round(((stats.byStatus?.converted || 0) / stats.total) * 100)
      : 0
    : 0;

  const filteredLeads = searchQuery
    ? leads.filter(
        (l) =>
          l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          l.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          l.company?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : leads;

  const statusFilters = ['All', 'new', 'qualified', 'hot', 'converted', 'lost'];

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Leads</p>
                <p className="text-2xl font-bold mt-1">{stats?.total || 0}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Qualified</p>
                <p className="text-2xl font-bold mt-1">{stats?.byStatus?.qualified || 0}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <UserCheck className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Hot Leads</p>
                <p className="text-2xl font-bold mt-1">{stats?.byStatus?.hot || 0}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                <Flame className="h-5 w-5 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Conversion Rate</p>
                <p className="text-2xl font-bold mt-1">{conversionRate}%</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Score Distribution */}
      {stats && stats.total > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Lead Score Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { label: 'New (0-30)', count: stats.byStatus?.new || 0, color: 'bg-gray-400', max: stats.total },
                { label: 'Qualified (31-60)', count: stats.byStatus?.qualified || 0, color: 'bg-blue-500', max: stats.total },
                { label: 'Hot (61-80)', count: stats.byStatus?.hot || 0, color: 'bg-orange-500', max: stats.total },
                { label: 'Converted (81-100)', count: stats.byStatus?.converted || 0, color: 'bg-emerald-500', max: stats.total },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground w-32 flex-shrink-0">{item.label}</span>
                  <div className="flex-1">
                    <div className="h-3 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                        style={{
                          width: `${item.max > 0 ? (item.count / item.max) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                  <span className="text-xs font-medium w-8 text-right">{item.count}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
              <span>Average Score: <strong>{stats.avgScore}</strong>/100</span>
              <span>Total Leads: <strong>{stats.total}</strong></span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Leads Table */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-sm">Leads</CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search leads..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-xs w-48"
                />
              </div>
            </div>
          </div>
          {/* Status Filters */}
          <div className="flex flex-wrap gap-2 mt-3">
            {statusFilters.map((s) => {
              const config = STATUS_CONFIG[s];
              const isActive = statusFilter === s;
              return (
                <Button
                  key={s}
                  variant={isActive ? 'default' : 'outline'}
                  size="sm"
                  className={`text-xs h-7 ${isActive ? '' : ''}`}
                  onClick={() => setStatusFilter(s)}
                >
                  {s === 'All' ? 'All' : config?.label || s}
                  {s !== 'All' && stats?.byStatus?.[s] !== undefined && (
                    <span className="ml-1 opacity-70">{stats.byStatus[s]}</span>
                  )}
                </Button>
              );
            })}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-sm text-muted-foreground">Loading leads...</div>
          ) : filteredLeads.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground">No leads found</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Name</TableHead>
                    <TableHead className="text-xs hidden sm:table-cell">Contact</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Company</TableHead>
                    <TableHead className="text-xs">Score</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs hidden lg:table-cell">Messages</TableHead>
                    <TableHead className="text-xs hidden lg:table-cell">Last Activity</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLeads.map((lead) => {
                    const statusConfig = STATUS_CONFIG[lead.status] || STATUS_CONFIG.new;
                    return (
                      <TableRow
                        key={lead.id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => handleLeadClick(lead)}
                      >
                        <TableCell className="text-sm font-medium">{lead.name}</TableCell>
                        <TableCell className="text-xs text-muted-foreground hidden sm:table-cell">
                          {lead.email || '-'}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground hidden md:table-cell">
                          {lead.company || '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress
                              value={lead.score}
                              className="w-16 h-1.5 [&>div]:bg-primary"
                            />
                            <span className="text-xs font-medium">{lead.score}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={statusConfig.variant}
                            className={statusConfig.className}
                          >
                            {statusConfig.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground hidden lg:table-cell">
                          {lead._count?.conversations || 0}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground hidden lg:table-cell">
                          {new Date(lead.updatedAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Lead Detail Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedLead?.name}
              {selectedLead && (
                <Badge
                  variant={STATUS_CONFIG[selectedLead.status]?.variant || 'secondary'}
                  className={STATUS_CONFIG[selectedLead.status]?.className}
                >
                  {STATUS_CONFIG[selectedLead.status]?.label || selectedLead.status}
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>

          {selectedLead && (
            <div className="space-y-4">
              {/* Score */}
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground">Lead Score:</span>
                <Progress value={selectedLead.score} className="flex-1 h-2 [&>div]:bg-primary" />
                <span className="text-sm font-bold">{selectedLead.score}/100</span>
              </div>

              {/* Contact Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                {selectedLead.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedLead.email}</span>
                  </div>
                )}
                {selectedLead.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedLead.phone}</span>
                  </div>
                )}
                {selectedLead.company && (
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedLead.company}</span>
                  </div>
                )}
                {selectedLead.budget && (
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedLead.budget}</span>
                  </div>
                )}
              </div>

              {/* Interests */}
              {selectedLead.interests && (
                <div>
                  <span className="text-xs text-muted-foreground">Interests:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {JSON.parse(selectedLead.interests).map((i: string) => (
                      <Badge key={i} variant="secondary" className="text-xs">{i}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {selectedLead.notes && (
                <div>
                  <span className="text-xs text-muted-foreground">Notes:</span>
                  <p className="text-sm mt-1">{selectedLead.notes}</p>
                </div>
              )}

              {/* Conversation History */}
              {selectedLead.conversations && selectedLead.conversations.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-1 mb-2">
                    <MessageSquare className="h-4 w-4" />
                    Conversation History
                  </h4>
                  <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar">
                    {selectedLead.conversations.map((conv) => (
                      <div
                        key={conv.id}
                        className={`text-xs p-2 rounded-lg ${
                          conv.role === 'user'
                            ? 'bg-primary/10 ml-8'
                            : 'bg-muted mr-8'
                        }`}
                      >
                        <span className="text-[10px] text-muted-foreground uppercase font-medium">
                          {conv.role}
                        </span>
                        <p className="mt-0.5 leading-relaxed">{conv.content}</p>
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(conv.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
