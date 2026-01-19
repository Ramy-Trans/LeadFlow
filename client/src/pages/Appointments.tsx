import { Layout } from "@/components/Layout";
import { useAppointments } from "@/hooks/use-appointments";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, Clock, MapPin, MoreVertical, Plus, User } from "lucide-react";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";

export default function Appointments() {
  const { data: appointments = [], isLoading } = useAppointments();

  if (isLoading) {
    return (
      <Layout>
        <div className="h-[80vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  // Sort by date ascending
  const sortedAppointments = [...appointments].sort((a, b) => 
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-display font-bold tracking-tight">Appointments</h2>
            <p className="text-muted-foreground mt-1">Upcoming meetings and calls with leads.</p>
          </div>
          <Button className="rounded-xl shadow-lg shadow-primary/25 bg-primary hover:bg-primary/90">
            <Plus className="w-4 h-4 mr-2" />
            New Appointment
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar Widget Placeholder - Using simple list for MVP but styled nicely */}
          <Card className="lg:col-span-2 border-border/50 shadow-sm rounded-2xl overflow-hidden">
             <div className="p-6 bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
                <h3 className="font-display font-bold text-lg flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5" />
                  Upcoming Schedule
                </h3>
             </div>
             <div className="divide-y divide-border/50">
               {sortedAppointments.length === 0 ? (
                 <div className="p-12 text-center text-muted-foreground">
                   No appointments scheduled yet.
                 </div>
               ) : (
                 sortedAppointments.map((apt) => (
                   <div key={apt.id} className="p-6 flex items-start gap-4 hover:bg-secondary/20 transition-colors">
                     <div className="flex flex-col items-center justify-center bg-secondary rounded-xl p-3 min-w-[4rem]">
                        <span className="text-xs font-bold text-muted-foreground uppercase">
                          {format(new Date(apt.date), "MMM")}
                        </span>
                        <span className="text-2xl font-bold font-display text-foreground">
                          {format(new Date(apt.date), "dd")}
                        </span>
                     </div>
                     <div className="flex-1 space-y-1">
                       <div className="flex items-center justify-between">
                         <h4 className="font-semibold text-base">{apt.title}</h4>
                         <DropdownMenu>
                           <DropdownMenuTrigger asChild>
                             <Button variant="ghost" size="icon" className="h-8 w-8">
                               <MoreVertical className="w-4 h-4" />
                             </Button>
                           </DropdownMenuTrigger>
                           <DropdownMenuContent align="end">
                             <DropdownMenuItem>Reschedule</DropdownMenuItem>
                             <DropdownMenuItem>Edit Details</DropdownMenuItem>
                             <DropdownMenuItem className="text-destructive">Cancel</DropdownMenuItem>
                           </DropdownMenuContent>
                         </DropdownMenu>
                       </div>
                       <div className="flex items-center gap-4 text-sm text-muted-foreground">
                         <div className="flex items-center gap-1.5">
                           <Clock className="w-3.5 h-3.5" />
                           {format(new Date(apt.date), "h:mm a")}
                         </div>
                         <div className="flex items-center gap-1.5">
                           <User className="w-3.5 h-3.5" />
                           Lead #{apt.leadId}
                         </div>
                       </div>
                       {apt.notes && (
                         <p className="text-sm text-muted-foreground/80 mt-2 line-clamp-1">{apt.notes}</p>
                       )}
                     </div>
                   </div>
                 ))
               )}
             </div>
          </Card>

          {/* Sidebar / Summary */}
          <div className="space-y-6">
            <Card className="border-border/50 shadow-sm rounded-2xl bg-gradient-to-b from-card to-secondary/20">
              <CardContent className="p-6">
                <h3 className="font-semibold mb-4">Quick Stats</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-background rounded-xl border border-border/50">
                    <span className="text-sm text-muted-foreground">This Week</span>
                    <span className="font-bold font-display text-lg">{sortedAppointments.length}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-background rounded-xl border border-border/50">
                    <span className="text-sm text-muted-foreground">Pending</span>
                    <span className="font-bold font-display text-lg">0</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
