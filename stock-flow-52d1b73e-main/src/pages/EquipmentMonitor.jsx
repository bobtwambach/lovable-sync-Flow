import React, { useState, useEffect } from "react";
import { Equipment } from "@/api/entities";
import { EquipmentRepairTicket } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Wrench, Calendar, Clock, Package } from "lucide-react";
import { format, addYears, differenceInDays, parseISO } from "date-fns";

const STATUS_COLORS = {
  Reported: "bg-yellow-100 text-yellow-800 border-yellow-200",
  Assigned: "bg-blue-100 text-blue-800 border-blue-200",
  "Parts Ordered": "bg-purple-100 text-purple-800 border-purple-200",
  "Under Repair": "bg-orange-100 text-orange-800 border-orange-200",
  "Awaiting Inspection": "bg-indigo-100 text-indigo-800 border-indigo-200",
  Completed: "bg-green-100 text-green-800 border-green-200",
  Cancelled: "bg-gray-100 text-gray-800 border-gray-200"
};

export default function EquipmentMonitor({ currentUser }) {
  const [equipment, setEquipment] = useState([]);
  const [repairTickets, setRepairTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    loadData();

    // Update time every minute
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    // Refresh data every 5 minutes
    const dataRefresh = setInterval(() => {
      loadData();
    }, 300000);

    return () => {
      clearInterval(timer);
      clearInterval(dataRefresh);
    };
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [equipmentData, ticketsData] = await Promise.all([
        Equipment.list(),
        EquipmentRepairTicket.list("-reported_date")
      ]);
      
      setEquipment(equipmentData);
      setRepairTickets(ticketsData.filter(t => t.status !== 'Completed' && t.status !== 'Cancelled'));
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getDOTInspectionAlerts = () => {
    const today = new Date();
    
    return equipment.filter(eq => {
      // Only show DOT alerts for Dump Trucks
      if (eq.sub_category !== "Dump Trucks") return false;
      if (!eq.next_dot_inspection_due_date) return false;
      
      const dueDate = parseISO(eq.next_dot_inspection_due_date);
      const daysUntilDue = differenceInDays(dueDate, today);
      
      return daysUntilDue <= 30;
    }).map(eq => ({
      ...eq,
      daysUntilDue: differenceInDays(parseISO(eq.next_dot_inspection_due_date), today)
    }));
  };

  const getScheduledMaintenanceAlerts = () => {
    const today = new Date();
    const alerts = [];
    
    equipment.forEach(eq => {
      if (eq.scheduled_maintenance_items && eq.scheduled_maintenance_items.length > 0) {
        eq.scheduled_maintenance_items
          .filter(item => item.status === 'Scheduled')
          .forEach(item => {
            const dueDate = parseISO(item.date);
            const daysUntilDue = differenceInDays(dueDate, today);
            
            if (daysUntilDue <= 7) {
              alerts.push({
                equipment: eq,
                maintenanceItem: item,
                daysUntilDue
              });
            }
          });
      }
    });
    
    return alerts.sort((a, b) => a.daysUntilDue - b.daysUntilDue);
  };

  const dotAlerts = getDOTInspectionAlerts();
  const maintenanceAlerts = getScheduledMaintenanceAlerts();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-8">
      <div className="max-w-[1920px] mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-6xl font-bold text-white mb-4">Equipment Monitor</h1>
          <div className="flex justify-center items-center gap-6 text-2xl text-gray-300">
            <span>{format(currentTime, 'EEEE, MMMM do, yyyy')}</span>
            <span className="text-amber-400 font-bold">{format(currentTime, 'h:mm a')}</span>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-8 mb-8">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-lg text-gray-400 mb-2">Active Repair Tickets</p>
                  <p className="text-5xl font-bold text-white">{repairTickets.length}</p>
                </div>
                <div className="p-4 bg-orange-900 rounded-xl">
                  <Wrench className="w-12 h-12 text-orange-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-lg text-gray-400 mb-2">DOT Inspections Due</p>
                  <p className="text-5xl font-bold text-white">{dotAlerts.length}</p>
                </div>
                <div className="p-4 bg-red-900 rounded-xl">
                  <AlertTriangle className="w-12 h-12 text-red-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-lg text-gray-400 mb-2">Upcoming Maintenance</p>
                  <p className="text-5xl font-bold text-white">{maintenanceAlerts.length}</p>
                </div>
                <div className="p-4 bg-blue-900 rounded-xl">
                  <Calendar className="w-12 h-12 text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Active Repair Tickets */}
        {repairTickets.length > 0 && (
          <Card className="bg-slate-800 border-slate-700 mb-8">
            <CardHeader className="border-b border-slate-700 p-6">
              <CardTitle className="flex items-center gap-3 text-3xl text-white">
                <Wrench className="w-8 h-8 text-orange-400" />
                Active Repair Tickets
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                {repairTickets.map((ticket) => (
                  <div key={ticket.id} className="bg-slate-700 rounded-lg p-6 hover:bg-slate-600 transition-colors">
                    <div className="flex items-center justify-between gap-6">
                      <div className="flex-1">
                        <div className="flex items-center gap-4 mb-3">
                          <h3 className="font-bold text-2xl text-white">{ticket.equipment_name}</h3>
                          <Badge className={`${STATUS_COLORS[ticket.status]} border text-lg px-4 py-1`}>
                            {ticket.status}
                          </Badge>
                          {ticket.take_out_of_service && (
                            <Badge variant="outline" className="bg-red-900 text-red-200 border-red-700 text-lg px-4 py-1">
                              Out of Service
                            </Badge>
                          )}
                        </div>
                        <p className="text-lg text-gray-300 mb-3">{ticket.description_of_damage}</p>
                        <div className="flex flex-wrap gap-6 text-sm text-gray-400">
                          <span>Reported: {format(parseISO(ticket.reported_date), 'MMM d, yyyy')}</span>
                          <span>By: {ticket.reported_by_name}</span>
                          {ticket.mechanic_name && <span>Mechanic: {ticket.mechanic_name}</span>}
                        </div>
                      </div>
                      {ticket.estimated_time_out_of_service && (
                        <div className="bg-slate-800 rounded-lg px-6 py-4 border-2 border-slate-600">
                          <div className="flex items-center gap-3">
                            <Clock className="w-6 h-6 text-gray-400" />
                            <div>
                              <p className="text-sm text-gray-400">Estimated</p>
                              <p className="text-3xl font-bold text-white">
                                {ticket.estimated_time_out_of_service}
                              </p>
                              <p className="text-sm text-gray-400">days</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* DOT Inspection Alerts */}
        {dotAlerts.length > 0 && (
          <Card className="bg-slate-800 border-slate-700 mb-8">
            <CardHeader className="border-b border-slate-700 p-6">
              <CardTitle className="flex items-center gap-3 text-3xl text-white">
                <AlertTriangle className="w-8 h-8 text-red-400" />
                DOT Inspections Due Soon (Dump Trucks Only)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                {dotAlerts.map((eq) => (
                  <div key={eq.id} className="bg-red-900 rounded-lg p-6 border-2 border-red-700">
                    <div className="flex items-center justify-between gap-6">
                      <div className="flex-1">
                        <h3 className="font-bold text-2xl text-red-100 mb-2">{eq.name}</h3>
                        <p className="text-lg text-red-200">
                          DOT Inspection due: {format(parseISO(eq.next_dot_inspection_due_date), 'MMM d, yyyy')}
                        </p>
                      </div>
                      <div className="bg-slate-800 rounded-lg px-6 py-4 border-2 border-red-600">
                        <p className="text-sm text-gray-400">Days until due</p>
                        <p className={`text-4xl font-bold ${eq.daysUntilDue <= 7 ? 'text-red-400' : 'text-orange-400'}`}>
                          {eq.daysUntilDue}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Scheduled Maintenance Alerts */}
        {maintenanceAlerts.length > 0 && (
          <Card className="bg-slate-800 border-slate-700 mb-8">
            <CardHeader className="border-b border-slate-700 p-6">
              <CardTitle className="flex items-center gap-3 text-3xl text-white">
                <Calendar className="w-8 h-8 text-blue-400" />
                Upcoming Scheduled Maintenance
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                {maintenanceAlerts.map((alert, index) => (
                  <div key={index} className="bg-blue-900 rounded-lg p-6 border-2 border-blue-700">
                    <div className="flex items-center justify-between gap-6">
                      <div className="flex-1">
                        <h3 className="font-bold text-2xl text-blue-100 mb-2">{alert.equipment.name}</h3>
                        <p className="text-lg text-blue-200 mb-1">{alert.maintenanceItem.description}</p>
                        <p className="text-sm text-blue-300">
                          Due: {format(parseISO(alert.maintenanceItem.date), 'MMM d, yyyy')}
                        </p>
                        {alert.maintenanceItem.repeat && (
                          <p className="text-xs text-blue-400 mt-1">
                            Repeats every {alert.maintenanceItem.frequency_days} days
                          </p>
                        )}
                      </div>
                      <div className="bg-slate-800 rounded-lg px-6 py-4 border-2 border-blue-600">
                        <p className="text-sm text-gray-400">Days until due</p>
                        <p className={`text-4xl font-bold ${alert.daysUntilDue <= 2 ? 'text-red-400' : 'text-blue-400'}`}>
                          {alert.daysUntilDue}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {repairTickets.length === 0 && dotAlerts.length === 0 && maintenanceAlerts.length === 0 && !isLoading && (
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-16 text-center">
              <Package className="w-24 h-24 text-slate-600 mx-auto mb-6" />
              <h3 className="text-3xl font-semibold text-slate-400 mb-3">All Clear!</h3>
              <p className="text-xl text-slate-500">No active repairs, inspections, or maintenance alerts at this time.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}