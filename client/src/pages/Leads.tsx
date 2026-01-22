import { Layout } from "@/components/Layout";
import { useLeads, useUpdateLead, useCreateLead } from "@/hooks/use-leads";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, Search, MoreHorizontal, Phone, Mail, Loader2, MessageSquare, CheckCircle, XCircle } from "lucide-react";
import { useState } from "react";
import { LeadForm } from "@/components/LeadForm";
import { type Lead } from "@shared/schema";
import { cn } from "@/lib/utils";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";

const COLUMNS = [
  { id: "new", title: "New Leads", color: "bg-blue-500/10 text-blue-500" },
  { id: "contacted", title: "Contacted", color: "bg-indigo-500/10 text-indigo-500" },
  { id: "closed", title: "Closed", color: "bg-emerald-500/10 text-emerald-500" },
];

export default function Leads() {
  const { data: leads = [], isLoading } = useLeads();
  const updateLeadMutation = useUpdateLead();
  const createLeadMutation = useCreateLead();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);

  const onDragEnd = (result: DropResult) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) return;

    const leadId = parseInt(draggableId);
    const newStatus = destination.droppableId;

    updateLeadMutation.mutate({ id: leadId, status: newStatus });
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="h-[80vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  // Group leads by status
  const leadsByStatus = COLUMNS.reduce((acc, col) => {
    acc[col.id] = leads.filter(l => l.status === col.id);
    return acc;
  }, {} as Record<string, Lead[]>);

  return (
    <Layout>
      <div className="flex flex-col h-[calc(100vh-8rem)]">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-3xl font-display font-bold tracking-tight">Leads Pipeline</h2>
            <p className="text-muted-foreground mt-1">Manage and track your leads through the sales process.</p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input 
                type="text" 
                placeholder="Filter leads..." 
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-card border border-border/50 focus:ring-2 focus:ring-primary/20 outline-none text-sm shadow-sm"
              />
            </div>
            <Button onClick={() => setIsCreateOpen(true)} className="rounded-xl shadow-lg shadow-primary/25 bg-primary hover:bg-primary/90">
              <Plus className="w-4 h-4 mr-2" />
              Add Lead
            </Button>
          </div>
        </div>

        <DragDropContext onDragEnd={onDragEnd}>
          <div className="flex-1 overflow-x-auto pb-4">
            <div className="flex gap-6 min-w-max h-full">
              {COLUMNS.map((col) => (
                <div key={col.id} className="w-80 flex flex-col gap-4">
                  <div className="flex items-center justify-between px-2">
                    <div className="flex items-center gap-2">
                      <span className={cn("px-2.5 py-0.5 rounded-md text-xs font-semibold", col.color)}>
                        {leadsByStatus[col.id]?.length || 0}
                      </span>
                      <h3 className="font-semibold text-sm text-foreground/80">{col.title}</h3>
                    </div>
                  </div>

                  <Droppable droppableId={col.id}>
                    {(provided, snapshot) => (
                      <div
                        {...provided.droppableProps}
                        ref={provided.innerRef}
                        className={cn(
                          "flex-1 bg-secondary/30 rounded-2xl p-3 space-y-3 transition-colors",
                          snapshot.isDraggingOver && "bg-secondary/60 ring-2 ring-primary/10"
                        )}
                      >
                        {leadsByStatus[col.id]?.map((lead, index) => (
                          <Draggable key={lead.id} draggableId={lead.id.toString()} index={index}>
                            {(provided, snapshot) => (
                              <Card
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                className={cn(
                                  "cursor-grab active:cursor-grabbing border-border/50 shadow-sm hover:shadow-md transition-all group",
                                  snapshot.isDragging && "rotate-2 scale-105 shadow-xl ring-2 ring-primary z-50 opacity-90"
                                )}
                              >
                                <CardContent className="p-4">
                                  <div className="flex justify-between items-start mb-2">
                                    <h4 className="font-semibold text-sm truncate pr-2">{lead.name}</h4>
                                    <div className="flex items-center gap-1">
                                      <div title={lead.notified ? "Notified" : "Not notified"}>
                                        {lead.notified ? (
                                          <CheckCircle className="w-3 h-3 text-green-500" />
                                        ) : (
                                          <XCircle className="w-3 h-3 text-muted-foreground" />
                                        )}
                                      </div>
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <Button variant="ghost" size="icon" className="h-6 w-6 -mr-2 -mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <MoreHorizontal className="w-4 h-4" />
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                          <DropdownMenuItem onClick={() => setEditingLead(lead)}>Edit Details</DropdownMenuItem>
                                          <DropdownMenuItem>Add Note</DropdownMenuItem>
                                          <DropdownMenuItem className="text-destructive">Archive</DropdownMenuItem>
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    </div>
                                  </div>

                                  <div className="space-y-2">
                                    {lead.email && (
                                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <Mail className="w-3 h-3" />
                                        <span className="truncate">{lead.email}</span>
                                      </div>
                                    )}
                                    {lead.phone && (
                                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <Phone className="w-3 h-3" />
                                        <span>{lead.phone}</span>
                                      </div>
                                    )}
                                    {lead.message && (
                                      <div className="flex items-start gap-2 text-xs text-muted-foreground">
                                        <MessageSquare className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                        <span className="line-clamp-2">{lead.message}</span>
                                      </div>
                                    )}
                                  </div>

                                  <div className="mt-3 flex items-center justify-between">
                                    <Badge variant="secondary" className="text-[10px] font-normal px-2 py-0 h-5">
                                      {lead.source}
                                    </Badge>
                                    <span className="text-[10px] text-muted-foreground">
                                      {new Date(lead.createdAt || '').toLocaleDateString()}
                                    </span>
                                  </div>
                                </CardContent>
                              </Card>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              ))}
            </div>
          </div>
        </DragDropContext>

        <LeadForm 
          open={isCreateOpen} 
          onOpenChange={setIsCreateOpen}
          onSubmit={(data) => {
            createLeadMutation.mutate(data, {
              onSuccess: () => setIsCreateOpen(false)
            });
          }}
          isSubmitting={createLeadMutation.isPending}
        />

        {editingLead && (
          <LeadForm
            open={!!editingLead}
            onOpenChange={(open) => !open && setEditingLead(null)}
            onSubmit={(data) => {
              updateLeadMutation.mutate({ id: editingLead.id, ...data }, {
                onSuccess: () => setEditingLead(null)
              });
            }}
            initialData={editingLead}
            isSubmitting={updateLeadMutation.isPending}
          />
        )}
      </div>
    </Layout>
  );
}
