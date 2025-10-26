
import React, { useState, useEffect } from "react";
import { Equipment } from "@/api/entities";
import { EquipmentRepairTicket } from "@/api/entities";
import { EquipmentMaintenanceRecord } from "@/api/entities";
import { Supplier } from "@/api/entities";
import { User } from "@/api/entities";
import { Position } from "@/api/entities/Position"; // Added import for Position
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Wrench, Pencil, Trash2, Save, X, AlertTriangle, Search, Package, User as UserIcon, ChevronLeft, Calendar, Clock, DollarSign, FileText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format, parseISO, addYears, addDays } from "date-fns";

const statusColors = {
  available: "bg-green-100 text-green-800 border-green-200",
  in_use: "bg-blue-100 text-blue-800 border-blue-200",
  maintenance: "bg-yellow-100 text-yellow-800 border-yellow-200",
  out_of_service: "bg-red-100 text-red-800 border-red-200"
};

const ticketStatusColors = {
  Reported: "bg-yellow-100 text-yellow-800 border-yellow-200",
  Assigned: "bg-blue-100 text-blue-800 border-blue-200",
  "Parts Ordered": "bg-purple-100 text-purple-800 border-purple-200",
  "Under Repair": "bg-orange-100 text-orange-800 border-orange-200",
  "Awaiting Inspection": "bg-indigo-100 text-indigo-800 border-indigo-200",
  Completed: "bg-green-100 text-green-800 border-green-200",
  Cancelled: "bg-gray-100 text-gray-800 border-gray-200"
};

export default function EquipmentManagement({ currentUser }) {
  const [equipment, setEquipment] = useState([]);
  const [filteredEquipment, setFilteredEquipment] = useState([]);
  const [users, setUsers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [positions, setPositions] = useState([]); // Added state for positions
  const [repairTickets, setRepairTickets] = useState([]);
  const [maintenanceRecords, setMaintenanceRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [divisionFilter, setDivisionFilter] = useState("all");
  const [subCategoryFilter, setSubCategoryFilter] = useState("all");

  // Equipment details dialog
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [selectedEquipmentTickets, setSelectedEquipmentTickets] = useState([]);
  const [selectedEquipmentMaintenance, setSelectedEquipmentMaintenance] = useState([]);

  // Repair ticket management
  const [showRepairTicketDialog, setShowRepairTicketDialog] = useState(false);
  const [editingTicket, setEditingTicket] = useState(null);
  const [ticketFormData, setTicketFormData] = useState({
    status: "Reported",
    mechanic_user_id: "",
    estimated_time_out_of_service: "",
    parts_supplier_id: "",
    parts_cost: 0,
    labor_cost: 0,
    repair_details: "",
    completion_date: "",
    mileage_at_repair: "",
    hours_at_repair: ""
  });

  // Submit repair ticket (for all users)
  const [showSubmitRepairDialog, setShowSubmitRepairDialog] = useState(false);
  const [submitRepairForm, setSubmitRepairForm] = useState({
    equipment_id: "",
    description_of_damage: "",
    take_out_of_service: false
  });

  // Maintenance record
  const [showMaintenanceDialog, setShowMaintenanceDialog] = useState(false);
  const [maintenanceFormData, setMaintenanceFormData] = useState({
    type: "Preventative",
    maintenance_date: format(new Date(), 'yyyy-MM-dd'),
    description: "",
    mileage_at_maintenance: "",
    hours_at_maintenance: "",
    cost: 0,
    notes: ""
  });

  // Scheduled maintenance
  const [showScheduledMaintenanceDialog, setShowScheduledMaintenanceDialog] = useState(false);
  const [scheduledMaintenanceForm, setScheduledMaintenanceForm] = useState({
    date: "",
    description: "",
    status: "Scheduled",
    repeat: false,
    frequency_days: 30
  });

  const [formData, setFormData] = useState({
    name: "",
    type: "",
    division: "",
    sub_category: "",
    status: "available",
    assigned_user_id: "none",
    current_mileage: 0,
    current_hours: 0,
    last_dot_inspection_date: "",
    next_dot_inspection_due_date: "",
    notes: ""
  });

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const isMechanic = () => {
    if (!currentUser) return false;
    return currentUser.position?.toLowerCase().includes('mechanic');
  };

  const accessLevel = getUserAccessLevel();
  const canAddEquipment = accessLevel === 'admin';
  const canEditEquipment = accessLevel === 'admin' || accessLevel === 'manager';
  const canDeleteEquipment = accessLevel === 'admin';
  const canManageRepairs = accessLevel === 'admin' || isMechanic();
  const canManageMaintenance = accessLevel === 'admin' || accessLevel === 'manager' || isMechanic();

  const loadData = async () => {
    setIsLoading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 50)); // Added delay as per outline

      const [equipmentData, suppliersData, positionsData, ticketsData, maintenanceData] = await Promise.all([
        Equipment.list(),
        Supplier.filter({ category: "Equipment" }), // Filtered suppliers by category
        Position.list(), // Fetched positions
        EquipmentRepairTicket.list("-reported_date"),
        EquipmentMaintenanceRecord.list("-maintenance_date")
      ]);

      setEquipment(equipmentData);
      setSuppliers(suppliersData);
      setPositions(positionsData); // Set positions state
      setRepairTickets(ticketsData);
      setMaintenanceRecords(maintenanceData);

      // Only try to load all users if admin or manager
      if (accessLevel === 'admin' || accessLevel === 'manager') {
        try {
          const usersData = await User.list();
          setUsers(usersData);
        } catch (error) {
          console.warn("Could not load all users (permission denied or API error):", error);
          setUsers(currentUser ? [currentUser] : []); // Fallback to current user if all users cannot be loaded
        }
      } else {
        // For non-admin/manager users, just set current user
        setUsers(currentUser ? [currentUser] : []);
      }

    } catch (error) {
      console.error("Error loading equipment data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [accessLevel]); // Added accessLevel as dependency for user loading logic

  useEffect(() => {
    let filtered = equipment;

    if (searchTerm) {
      filtered = filtered.filter(eq =>
        eq.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        eq.type?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(eq => eq.status === statusFilter);
    }

    if (divisionFilter !== "all") {
      filtered = filtered.filter(eq => {
        return eq.division && eq.division.toLowerCase() === divisionFilter.toLowerCase();
      });
    }

    if (subCategoryFilter !== "all") {
      filtered = filtered.filter(eq => {
        return eq.sub_category && eq.sub_category.toLowerCase() === subCategoryFilter.toLowerCase();
      });
    }

    setFilteredEquipment(filtered);
  }, [equipment, searchTerm, statusFilter, divisionFilter, subCategoryFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Check permission based on whether it's an add or edit operation
    if (!editingEquipment && !canAddEquipment) {
      alert("Only administrators can add new equipment.");
      return;
    }
    if (editingEquipment && !canEditEquipment) {
      alert("Only administrators and managers can edit equipment.");
      return;
    }

    const dataToSave = {
      ...formData,
      assigned_user_id: formData.assigned_user_id === "none" ? null : formData.assigned_user_id,
      division: formData.division === "" ? null : formData.division,
      sub_category: formData.sub_category === "" ? null : formData.sub_category,
      current_mileage: parseFloat(formData.current_mileage) || 0,
      current_hours: parseFloat(formData.current_hours) || 0,
      last_dot_inspection_date: formData.last_dot_inspection_date || null,
      next_dot_inspection_due_date: formData.next_dot_inspection_due_date || null
    };

    if (editingEquipment) {
      await Equipment.update(editingEquipment.id, dataToSave);
    } else {
      await Equipment.create(dataToSave);
    }
    setShowForm(false);
    setEditingEquipment(null);
    setFormData({
      name: "",
      type: "",
      division: "",
      sub_category: "",
      status: "available",
      assigned_user_id: "none",
      current_mileage: 0,
      current_hours: 0,
      last_dot_inspection_date: "",
      next_dot_inspection_due_date: "",
      notes: ""
    });
    await loadData();
  };

  const handleEdit = (eq) => {
    if (!canEditEquipment) {
      alert("Only administrators and managers can edit equipment.");
      return;
    }
    setEditingEquipment(eq);
    setFormData({
      ...eq,
      division: eq.division || "",
      sub_category: eq.sub_category || "",
      assigned_user_id: eq.assigned_user_id || "none",
      current_mileage: eq.current_mileage || 0,
      current_hours: eq.current_hours || 0,
      last_dot_inspection_date: eq.last_dot_inspection_date || "",
      next_dot_inspection_due_date: eq.next_dot_inspection_due_date || ""
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!canDeleteEquipment) {
      alert("Only administrators can delete equipment.");
      return;
    }
    if (confirm("Are you sure you want to delete this equipment?")) {
      await Equipment.delete(id);
      loadData();
    }
  };

  const handleViewDetails = (eq) => {
    setSelectedEquipment(eq);
    setSelectedEquipmentTickets(repairTickets.filter(t => t.equipment_id === eq.id));
    setSelectedEquipmentMaintenance(maintenanceRecords.filter(m => m.equipment_id === eq.id));
    setShowDetailsDialog(true);
  };

  const handleEditTicket = (ticket) => {
    if (!canManageRepairs) {
      alert("Only administrators and mechanics can manage repair tickets.");
      return;
    }
    setEditingTicket(ticket);
    setTicketFormData({
      status: ticket.status || "Reported",
      mechanic_user_id: ticket.mechanic_user_id || "",
      estimated_time_out_of_service: ticket.estimated_time_out_of_service || "",
      parts_supplier_id: ticket.parts_supplier_id || "",
      parts_cost: ticket.parts_cost || 0,
      labor_cost: ticket.labor_cost || 0,
      repair_details: ticket.repair_details || "",
      completion_date: ticket.completion_date || "",
      mileage_at_repair: ticket.mileage_at_repair || "",
      hours_at_repair: ticket.hours_at_repair || ""
    });
    setShowRepairTicketDialog(true);
  };

  const handleSaveTicket = async (e) => {
    e.preventDefault();
    
    if (!canManageRepairs || !editingTicket) {
      alert("Only administrators and mechanics can update repair tickets.");
      return;
    }

    try {
      const totalCost = parseFloat(ticketFormData.parts_cost || 0) + parseFloat(ticketFormData.labor_cost || 0);
      
      const mechanic = users.find(u => u.id === ticketFormData.mechanic_user_id);
      const supplier = suppliers.find(s => s.id === ticketFormData.parts_supplier_id);

      const updateData = {
        ...ticketFormData,
        mechanic_name: mechanic?.display_name || mechanic?.full_name || null,
        parts_supplier_name: supplier?.business_name || null,
        total_repair_cost: totalCost,
        mileage_at_repair: ticketFormData.mileage_at_repair ? parseFloat(ticketFormData.mileage_at_repair) : null,
        hours_at_repair: ticketFormData.hours_at_repair ? parseFloat(ticketFormData.hours_at_repair) : null
      };

      await EquipmentRepairTicket.update(editingTicket.id, updateData);

      // If ticket is completed, update equipment status and lifetime repair cost
      if (ticketFormData.status === "Completed" && editingTicket.take_out_of_service) {
        const eq = equipment.find(e => e.id === editingTicket.equipment_id);
        if (eq) {
          const newLifetimeCost = (eq.lifetime_repair_cost || 0) + totalCost;
          await Equipment.update(eq.id, {
            status: "available",
            lifetime_repair_cost: newLifetimeCost,
            current_mileage: ticketFormData.mileage_at_repair ? parseFloat(ticketFormData.mileage_at_repair) : eq.current_mileage,
            current_hours: ticketFormData.hours_at_repair ? parseFloat(ticketFormData.hours_at_repair) : eq.current_hours
          });
        }
      }

      setShowRepairTicketDialog(false);
      setEditingTicket(null);
      await loadData();
      
      if (selectedEquipment) {
        const updatedTickets = await EquipmentRepairTicket.list("-reported_date");
        setSelectedEquipmentTickets(updatedTickets.filter(t => t.equipment_id === selectedEquipment.id));
      }
    } catch (error) {
      console.error("Error updating repair ticket:", error);
      alert("Failed to update repair ticket. Please try again.");
    }
  };

  const handleSubmitRepairTicket = async (e) => {
    e.preventDefault();

    if (!currentUser) {
      alert("You must be logged in to submit a repair ticket.");
      return;
    }

    if (!submitRepairForm.equipment_id || !submitRepairForm.description_of_damage) {
      alert("Please select equipment and describe the damage.");
      return;
    }

    try {
      const selectedEq = equipment.find(eq => eq.id === submitRepairForm.equipment_id);
      
      const ticketData = {
        equipment_id: submitRepairForm.equipment_id,
        equipment_name: selectedEq?.name || "Unknown",
        reported_by_user_id: currentUser.id,
        reported_by_name: currentUser.display_name || currentUser.full_name || currentUser.email,
        reported_date: format(new Date(), 'yyyy-MM-dd'),
        description_of_damage: submitRepairForm.description_of_damage,
        take_out_of_service: submitRepairForm.take_out_of_service,
        status: "Reported"
      };

      await EquipmentRepairTicket.create(ticketData);

      // If marked to take out of service, update equipment status
      if (submitRepairForm.take_out_of_service) {
        await Equipment.update(submitRepairForm.equipment_id, {
          ...selectedEq,
          status: "out_of_service"
        });
      }

      setShowSubmitRepairDialog(false);
      setSubmitRepairForm({
        equipment_id: "",
        description_of_damage: "",
        take_out_of_service: false
      });

      alert("Repair ticket submitted successfully!");
      await loadData();
    } catch (error) {
      console.error("Error submitting repair ticket:", error);
      alert("Failed to submit repair ticket. Please try again.");
    }
  };

  const handleAddMaintenanceRecord = () => {
    setMaintenanceFormData({
      type: "Preventative",
      maintenance_date: format(new Date(), 'yyyy-MM-dd'),
      description: "",
      mileage_at_maintenance: selectedEquipment?.current_mileage || "",
      hours_at_maintenance: selectedEquipment?.current_hours || "",
      cost: 0,
      notes: ""
    });
    setShowMaintenanceDialog(true);
  };

  const handleSaveMaintenanceRecord = async (e) => {
    e.preventDefault();
    
    if (!selectedEquipment) return;

    try {
      const recordData = {
        equipment_id: selectedEquipment.id,
        equipment_name: selectedEquipment.name,
        ...maintenanceFormData,
        performed_by_user_id: currentUser.id,
        performed_by_name: currentUser.display_name || currentUser.full_name,
        mileage_at_maintenance: maintenanceFormData.mileage_at_maintenance ? parseFloat(maintenanceFormData.mileage_at_maintenance) : null,
        hours_at_maintenance: maintenanceFormData.hours_at_maintenance ? parseFloat(maintenanceFormData.hours_at_maintenance) : null,
        cost: parseFloat(maintenanceFormData.cost) || 0
      };

      await EquipmentMaintenanceRecord.create(recordData);

      // Update equipment's last maintenance date and mileage/hours if provided
      const updateData = {
        last_maintenance_date: maintenanceFormData.maintenance_date
      };
      
      if (maintenanceFormData.mileage_at_maintenance) {
        updateData.current_mileage = parseFloat(maintenanceFormData.mileage_at_maintenance);
      }
      if (maintenanceFormData.hours_at_maintenance) {
        updateData.current_hours = parseFloat(maintenanceFormData.hours_at_maintenance);
      }

      // If this is a DOT inspection, update DOT dates
      if (maintenanceFormData.type === "DOT Inspection" && selectedEquipment.sub_category === "Dump Trucks") {
        updateData.last_dot_inspection_date = maintenanceFormData.maintenance_date;
        updateData.next_dot_inspection_due_date = format(addYears(parseISO(maintenanceFormData.maintenance_date), 1), 'yyyy-MM-dd');
      }

      await Equipment.update(selectedEquipment.id, updateData);

      setShowMaintenanceDialog(false);
      await loadData();
      
      const updatedMaintenance = await EquipmentMaintenanceRecord.list("-maintenance_date");
      setSelectedEquipmentMaintenance(updatedMaintenance.filter(m => m.equipment_id === selectedEquipment.id));
    } catch (error) {
      console.error("Error saving maintenance record:", error);
      alert("Failed to save maintenance record. Please try again.");
    }
  };

  const handleAddScheduledMaintenance = () => {
    setScheduledMaintenanceForm({
      date: "",
      description: "",
      status: "Scheduled",
      repeat: false,
      frequency_days: 30
    });
    setShowScheduledMaintenanceDialog(true);
  };

  const handleSaveScheduledMaintenance = async (e) => {
    e.preventDefault();
    
    if (!selectedEquipment) return;

    try {
      const currentItems = selectedEquipment.scheduled_maintenance_items || [];
      const newItems = [...currentItems, scheduledMaintenanceForm];

      await Equipment.update(selectedEquipment.id, {
        scheduled_maintenance_items: newItems
      });

      setShowScheduledMaintenanceDialog(false);
      await loadData();
      
      const updatedEq = equipment.find(e => e.id === selectedEquipment.id);
      if (updatedEq) {
        setSelectedEquipment(updatedEq);
      }
    } catch (error) {
      console.error("Error adding scheduled maintenance:", error);
      alert("Failed to add scheduled maintenance. Please try again.");
    }
  };

  const handleMarkScheduledMaintenanceComplete = async (index) => {
    if (!selectedEquipment) return;

    try {
      const currentItems = [...(selectedEquipment.scheduled_maintenance_items || [])];
      const completedItem = { ...currentItems[index] }; // Create a copy to avoid direct state mutation
      completedItem.status = "Completed";
      currentItems[index] = completedItem; // Update the item in the array

      // If this is a repeating item, create the next scheduled occurrence
      if (completedItem.repeat && completedItem.frequency_days) {
        const nextDate = format(
          addDays(parseISO(completedItem.date), completedItem.frequency_days),
          'yyyy-MM-dd'
        );
        
        currentItems.push({
          date: nextDate,
          description: completedItem.description,
          status: "Scheduled",
          repeat: true,
          frequency_days: completedItem.frequency_days
        });
      }

      await Equipment.update(selectedEquipment.id, {
        scheduled_maintenance_items: currentItems
      });

      await loadData();
      
      const updatedEq = equipment.find(e => e.id === selectedEquipment.id);
      if (updatedEq) {
        setSelectedEquipment(updatedEq);
      }
    } catch (error) {
      console.error("Error updating scheduled maintenance:", error);
      alert("Failed to update scheduled maintenance. Please try again.");
    }
  };

  // Filter mechanics based on positions data
  const mechanics = users.filter(u => {
    const userPosition = positions.find(p => p.id === u.position_id);
    return userPosition?.name?.toLowerCase().includes('mechanic');
  });

  const equipmentSuppliers = suppliers.filter(s => s.category === "Equipment");

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-4">
          <Link to={createPageUrl("Home")} className="inline-flex items-center text-green-600 hover:text-green-800 text-sm font-medium transition-colors">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Home
          </Link>
        </div>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-green-700 mb-2">Equipment Management</h1>
            <p className="text-gray-600">Manage equipment inventory, repairs, and maintenance</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() => {
                setSubmitRepairForm({
                  equipment_id: "",
                  description_of_damage: "",
                  take_out_of_service: false
                });
                setShowSubmitRepairDialog(true);
              }}
              className="bg-red-500 hover:bg-red-600 text-white shadow-md"
            >
              <Wrench className="w-5 h-5 mr-2" />
              Submit Repair Ticket
            </Button>
            {canAddEquipment && (
              <Button
                onClick={() => {
                  setEditingEquipment(null);
                  setFormData({
                    name: "",
                    type: "",
                    division: "",
                    sub_category: "",
                    status: "available",
                    assigned_user_id: "none",
                    current_mileage: 0,
                    current_hours: 0,
                    last_dot_inspection_date: "",
                    next_dot_inspection_due_date: "",
                    notes: ""
                  });
                  setShowForm(!showForm);
                }}
                className="bg-amber-500 hover:bg-amber-600 text-white shadow-md"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Equipment
              </Button>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4 flex-wrap">
            <div className="flex-1 relative min-w-[200px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                placeholder="Search equipment..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-gray-300"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48 border-gray-300">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="in_use">In Use</SelectItem>
                <SelectItem value="maintenance">Maintenance</SelectItem>
                <SelectItem value="out_of_service">Out of Service</SelectItem>
              </SelectContent>
            </Select>
            <Select value={divisionFilter} onValueChange={setDivisionFilter}>
              <SelectTrigger className="w-full md:w-48 border-gray-300">
                <SelectValue placeholder="Filter by division" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Divisions</SelectItem>
                <SelectItem value="Landscape">Landscape</SelectItem>
                <SelectItem value="Maintenance">Maintenance</SelectItem>
                <SelectItem value="Snow">Snow</SelectItem>
              </SelectContent>
            </Select>
            <Select value={subCategoryFilter} onValueChange={setSubCategoryFilter}>
              <SelectTrigger className="w-full md:w-48 border-gray-300">
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="Trucks">Trucks</SelectItem>
                <SelectItem value="Dump Trucks">Dump Trucks</SelectItem>
                <SelectItem value="Trailers">Trailers</SelectItem>
                <SelectItem value="Equipment">Equipment</SelectItem>
                <SelectItem value="Small Engine">Small Engine</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Add Equipment Form */}
        <AnimatePresence>
          {showForm && (canAddEquipment || (editingEquipment && canEditEquipment)) && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-8"
            >
              <Card className="border-none shadow-xl">
                <CardHeader className="border-b border-gray-100">
                  <CardTitle className="text-xl font-bold text-gray-900">
                    {editingEquipment ? 'Edit Equipment' : 'New Equipment'}
                  </CardTitle>
                </CardHeader>
                <form onSubmit={handleSubmit}>
                  <CardContent className="p-6 space-y-5">
                    <div className="grid md:grid-cols-2 gap-5">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Equipment Name *
                        </label>
                        <Input
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g., Ford F-150"
                          required
                          className="border-gray-300"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Type *
                        </label>
                        <Input
                          value={formData.type}
                          onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                          placeholder="e.g., Truck, Mower, Trailer"
                          required
                          className="border-gray-300"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Division
                        </label>
                        <Select
                          value={formData.division}
                          onValueChange={(value) => setFormData({ ...formData, division: value })}
                        >
                          <SelectTrigger className="border-gray-300">
                            <SelectValue placeholder="Select division" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={null}>Select Division</SelectItem>
                            <SelectItem value="Landscape">Landscape</SelectItem>
                            <SelectItem value="Maintenance">Maintenance</SelectItem>
                            <SelectItem value="Snow">Snow</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Sub-Category
                        </label>
                        <Select
                          value={formData.sub_category}
                          onValueChange={(value) => setFormData({ ...formData, sub_category: value })}
                        >
                          <SelectTrigger className="border-gray-300">
                            <SelectValue placeholder="Select sub-category" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={null}>Select Sub-Category</SelectItem>
                            <SelectItem value="Trucks">Trucks</SelectItem>
                            <SelectItem value="Dump Trucks">Dump Trucks</SelectItem>
                            <SelectItem value="Trailers">Trailers</SelectItem>
                            <SelectItem value="Equipment">Equipment</SelectItem>
                            <SelectItem value="Small Engine">Small Engine</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Status
                        </label>
                        <Select
                          value={formData.status}
                          onValueChange={(value) => setFormData({ ...formData, status: value })}
                        >
                          <SelectTrigger className="border-gray-300">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="available">Available</SelectItem>
                            <SelectItem value="in_use">In Use</SelectItem>
                            <SelectItem value="maintenance">Maintenance</SelectItem>
                            <SelectItem value="out_of_service">Out of Service</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {(formData.sub_category === "Trucks" || formData.sub_category === "Dump Trucks") && (
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">Assigned User</label>
                          <Select
                            value={formData.assigned_user_id}
                            onValueChange={(value) => setFormData({ ...formData, assigned_user_id: value })}
                          >
                            <SelectTrigger className="border-gray-300">
                              <SelectValue placeholder="Select user" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">No User Assigned</SelectItem>
                              {users.map(user => (
                                <SelectItem key={user.id} value={user.id}>
                                  {user.display_name || user.full_name || user.email}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Current Mileage
                        </label>
                        <Input
                          type="number"
                          value={formData.current_mileage}
                          onChange={(e) => setFormData({ ...formData, current_mileage: e.target.value })}
                          placeholder="0"
                          className="border-gray-300"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Current Hours
                        </label>
                        <Input
                          type="number"
                          value={formData.current_hours}
                          onChange={(e) => setFormData({ ...formData, current_hours: e.target.value })}
                          placeholder="0"
                          className="border-gray-300"
                        />
                      </div>

                      {formData.sub_category === "Dump Trucks" && (
                        <>
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">
                              Last DOT Inspection
                            </label>
                            <Input
                              type="date"
                              value={formData.last_dot_inspection_date}
                              onChange={(e) => {
                                const lastDate = e.target.value;
                                setFormData({ 
                                  ...formData, 
                                  last_dot_inspection_date: lastDate,
                                  next_dot_inspection_due_date: lastDate ? format(addYears(parseISO(lastDate), 1), 'yyyy-MM-dd') : ""
                                });
                              }}
                              className="border-gray-300"
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">
                              Next DOT Inspection Due
                            </label>
                            <Input
                              type="date"
                              value={formData.next_dot_inspection_due_date}
                              onChange={(e) => setFormData({ ...formData, next_dot_inspection_due_date: e.target.value })}
                              className="border-gray-300"
                            />
                          </div>
                        </>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Notes
                      </label>
                      <Textarea
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        placeholder="Additional notes..."
                        className="h-24 border-gray-300"
                      />
                    </div>
                  </CardContent>
                  <div className="border-t border-gray-100 p-6 flex justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowForm(false);
                        setEditingEquipment(null);
                      }}
                      className="border-gray-300"
                    >
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="bg-amber-500 hover:bg-amber-600 text-white"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      Save Equipment
                    </Button>
                  </div>
                </form>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Equipment Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredEquipment.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
              >
                <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer" onClick={() => handleViewDetails(item)}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3 flex-1">
                        <div className={`p-3 rounded-xl ${
                          item.status === 'available' ? 'bg-green-100' :
                          item.status === 'in_use' ? 'bg-blue-100' :
                          item.status === 'maintenance' ? 'bg-yellow-100' :
                          'bg-red-100'
                        }`}>
                          <Package className={`w-6 h-6 ${
                            item.status === 'available' ? 'text-green-600' :
                            item.status === 'in_use' ? 'text-blue-600' :
                            item.status === 'maintenance' ? 'text-yellow-600' :
                            'text-red-600'
                          }`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-lg text-gray-900 truncate">{item.name}</h3>
                          <div className="flex flex-wrap gap-2 mt-1">
                            <Badge className={`${statusColors[item.status]} border`}>
                              {item.status.replace(/_/g, ' ')}
                            </Badge>
                            {item.division && (
                              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                {item.division}
                              </Badge>
                            )}
                            {item.sub_category && (
                              <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                                {item.sub_category}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      {(canEditEquipment || canDeleteEquipment) && (
                        <div className="flex gap-2 ml-2" onClick={(e) => e.stopPropagation()}>
                          {canEditEquipment && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(item)}
                              className="text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                          )}
                          {canDeleteEquipment && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(item.id)}
                              className="text-gray-400 hover:text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2 mb-4">
                      {item.type && (
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                          <span className="font-medium">Type:</span>
                          <span>{item.type}</span>
                        </div>
                      )}
                      {item.assigned_user_id && (
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                          <UserIcon className="w-4 h-4 text-gray-400" />
                          <span className="font-medium">Assigned to:</span>
                          <span>{users.find(u => u.id === item.assigned_user_id)?.display_name || users.find(u => u.id === item.assigned_user_id)?.full_name || users.find(u => u.id === item.assigned_user_id)?.email || 'Unknown User'}</span>
                        </div>
                      )}
                      {(item.current_mileage > 0 || item.current_hours > 0) && (
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          {item.current_mileage > 0 && (
                            <span><strong>Mileage:</strong> {item.current_mileage.toLocaleString()}</span>
                          )}
                          {item.current_hours > 0 && (
                            <span><strong>Hours:</strong> {item.current_hours.toLocaleString()}</span>
                          )}
                        </div>
                      )}
                    </div>

                    {repairTickets.filter(t => t.equipment_id === item.id && t.status !== 'Completed' && t.status !== 'Cancelled').length > 0 && (
                      <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-2">
                        <div className="flex items-center gap-2 text-orange-700 text-sm font-medium">
                          <AlertTriangle className="w-4 h-4" />
                          <span>{repairTickets.filter(t => t.equipment_id === item.id && t.status !== 'Completed' && t.status !== 'Cancelled').length} Active Repair Ticket(s)</span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredEquipment.length === 0 && !isLoading && !showForm && (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package className="w-10 h-10 text-gray-400" />
            </div>
            <p className="text-gray-500 text-lg mb-2">No equipment found</p>
            <p className="text-gray-400 mb-6">
              {searchTerm || statusFilter !== "all" || divisionFilter !== "all" || subCategoryFilter !== "all" ? "Try adjusting your filters" : "Add your first equipment to get started"}
            </p>
            {canAddEquipment && !searchTerm && statusFilter === "all" && divisionFilter === "all" && subCategoryFilter === "all" && (
              <Button
                onClick={() => {
                  setShowForm(true);
                  setFormData({
                    name: "",
                    type: "",
                    division: "",
                    sub_category: "",
                    status: "available",
                    assigned_user_id: "none",
                    current_mileage: 0,
                    current_hours: 0,
                    last_dot_inspection_date: "",
                    next_dot_inspection_due_date: "",
                    notes: ""
                  });
                }}
                className="bg-amber-500 hover:bg-amber-600 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Equipment
              </Button>
            )}
          </div>
        )}

        {/* Equipment Details Dialog */}
        <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
          <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">{selectedEquipment?.name}</DialogTitle>
              <DialogDescription>
                Complete equipment information, repair history, and maintenance records
              </DialogDescription>
            </DialogHeader>

            {selectedEquipment && (
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="repairs">
                    Repairs
                    {selectedEquipmentTickets.filter(t => t.status !== 'Completed' && t.status !== 'Cancelled').length > 0 && (
                      <Badge className="ml-2 bg-orange-500 text-white">{selectedEquipmentTickets.filter(t => t.status !== 'Completed' && t.status !== 'Cancelled').length}</Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
                  <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Equipment Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-gray-500">Type</p>
                          <p className="font-medium">{selectedEquipment.type || "N/A"}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Status</p>
                          <Badge className={`${statusColors[selectedEquipment.status]} border`}>
                            {selectedEquipment.status.replace(/_/g, ' ')}
                          </Badge>
                        </div>
                        {selectedEquipment.division && (
                          <div>
                            <p className="text-sm text-gray-500">Division</p>
                            <p className="font-medium">{selectedEquipment.division}</p>
                          </div>
                        )}
                        {selectedEquipment.sub_category && (
                          <div>
                            <p className="text-sm text-gray-500">Sub-Category</p>
                            <p className="font-medium">{selectedEquipment.sub_category}</p>
                          </div>
                        )}
                        {selectedEquipment.assigned_user_id && (
                          <div>
                            <p className="text-sm text-gray-500">Assigned User</p>
                            <p className="font-medium">{users.find(u => u.id === selectedEquipment.assigned_user_id)?.display_name || users.find(u => u.id === selectedEquipment.assigned_user_id)?.full_name || "Unknown"}</p>
                          </div>
                        )}
                        {selectedEquipment.current_mileage > 0 && (
                          <div>
                            <p className="text-sm text-gray-500">Current Mileage</p>
                            <p className="font-medium">{selectedEquipment.current_mileage.toLocaleString()} miles</p>
                          </div>
                        )}
                        {selectedEquipment.current_hours > 0 && (
                          <div>
                            <p className="text-sm text-gray-500">Current Hours</p>
                            <p className="font-medium">{selectedEquipment.current_hours.toLocaleString()} hours</p>
                          </div>
                        )}
                        {selectedEquipment.sub_category === "Dump Trucks" && selectedEquipment.last_dot_inspection_date && (
                          <div>
                            <p className="text-sm text-gray-500">Last DOT Inspection</p>
                            <p className="font-medium">{format(parseISO(selectedEquipment.last_dot_inspection_date), 'MMM d, yyyy')}</p>
                          </div>
                        )}
                        {selectedEquipment.sub_category === "Dump Trucks" && selectedEquipment.next_dot_inspection_due_date && (
                          <div>
                            <p className="text-sm text-gray-500">Next DOT Inspection Due</p>
                            <p className="font-medium">{format(parseISO(selectedEquipment.next_dot_inspection_due_date), 'MMM d, yyyy')}</p>
                          </div>
                        )}
                        {selectedEquipment.lifetime_repair_cost > 0 && (
                          <div>
                            <p className="text-sm text-gray-500">Lifetime Repair Cost</p>
                            <p className="font-medium text-red-600">${selectedEquipment.lifetime_repair_cost.toFixed(2)}</p>
                          </div>
                        )}
                        {selectedEquipment.last_maintenance_date && (
                          <div>
                            <p className="text-sm text-gray-500">Last Maintenance</p>
                            <p className="font-medium">{format(parseISO(selectedEquipment.last_maintenance_date), 'MMM d, yyyy')}</p>
                          </div>
                        )}
                      </div>
                      {selectedEquipment.notes && (
                        <div>
                          <p className="text-sm text-gray-500 mb-1">Notes</p>
                          <p className="text-gray-700">{selectedEquipment.notes}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="repairs" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold">Repair Tickets</h3>
                  </div>

                  {selectedEquipmentTickets.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 rounded-lg">
                      <Wrench className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500">No repair tickets found</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {selectedEquipmentTickets.map((ticket) => (
                        <Card key={ticket.id} className="border-2">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between gap-6">
                              <div className="flex-1">
                                <div className="flex items-center gap-4 mb-2">
                                  <Badge className={`${ticketStatusColors[ticket.status]} border`}>
                                    {ticket.status}
                                  </Badge>
                                  {ticket.take_out_of_service && (
                                    <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                                      Out of Service
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-gray-700 mb-2">{ticket.description_of_damage}</p>
                                <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                                  <span>Reported: {format(parseISO(ticket.reported_date), 'MMM d, yyyy')}</span>
                                  <span>By: {ticket.reported_by_name}</span>
                                  {ticket.mechanic_name && <span>Mechanic: {ticket.mechanic_name}</span>}
                                </div>
                                {ticket.total_repair_cost > 0 && (
                                  <div className="mt-2">
                                    <span className="text-sm font-medium text-gray-700">Total Cost: </span>
                                    <span className="text-red-600 font-bold">${ticket.total_repair_cost.toFixed(2)}</span>
                                  </div>
                                )}
                              </div>
                              {canManageRepairs && ticket.status !== 'Completed' && ticket.status !== 'Cancelled' && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditTicket(ticket)}
                                  className="ml-4"
                                >
                                  <Pencil className="w-4 h-4 mr-2" />
                                  Manage
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="maintenance" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold">Maintenance Records</h3>
                    {canManageMaintenance && (
                      <Button
                        onClick={handleAddMaintenanceRecord}
                        className="bg-amber-500 hover:bg-amber-600 text-white"
                        size="sm"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add Record
                      </Button>
                    )}
                  </div>

                  {selectedEquipmentMaintenance.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 rounded-lg">
                      <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500">No maintenance records found</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedEquipmentMaintenance.map((record) => (
                        <Card key={record.id}>
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                    {record.type}
                                  </Badge>
                                  <span className="text-sm text-gray-500">{format(parseISO(record.maintenance_date), 'MMM d, yyyy')}</span>
                                </div>
                                <p className="text-gray-700 mb-2">{record.description}</p>
                                <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                                  <span>By: {record.performed_by_name}</span>
                                  {record.mileage_at_maintenance && <span>Mileage: {record.mileage_at_maintenance.toLocaleString()}</span>}
                                  {record.hours_at_maintenance && <span>Hours: {record.hours_at_maintenance.toLocaleString()}</span>}
                                  {record.cost > 0 && <span>Cost: ${record.cost.toFixed(2)}</span>}
                                </div>
                                {record.notes && (
                                  <p className="text-sm text-gray-600 mt-2">{record.notes}</p>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="scheduled" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold">Scheduled Maintenance</h3>
                    {canManageMaintenance && (
                      <Button
                        onClick={handleAddScheduledMaintenance}
                        className="bg-amber-500 hover:bg-amber-600 text-white"
                        size="sm"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Schedule Maintenance
                      </Button>
                    )}
                  </div>

                  {(!selectedEquipment.scheduled_maintenance_items || selectedEquipment.scheduled_maintenance_items.length === 0) ? (
                    <div className="text-center py-12 bg-gray-50 rounded-lg">
                      <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500">No scheduled maintenance items</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedEquipment.scheduled_maintenance_items
                        .sort((a, b) => new Date(a.date) - new Date(b.date))
                        .map((item, index) => (
                        <Card key={index} className={item.status === 'Completed' ? 'opacity-60' : ''}>
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <Badge variant="outline" className={item.status === 'Scheduled' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' : 'bg-green-50 text-green-700 border-green-200'}>
                                    {item.status}
                                  </Badge>
                                  {item.repeat && (
                                    <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                      Repeats every {item.frequency_days} days
                                    </Badge>
                                  )}
                                  <span className="text-sm text-gray-500">{format(parseISO(item.date), 'MMM d, yyyy')}</span>
                                </div>
                                <p className="text-gray-700">{item.description}</p>
                              </div>
                              {canManageMaintenance && item.status === 'Scheduled' && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleMarkScheduledMaintenanceComplete(index)}
                                  className="ml-4"
                                >
                                  Mark Complete
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            )}
          </DialogContent>
        </Dialog>

        {/* Repair Ticket Management Dialog */}
        <Dialog open={showRepairTicketDialog} onOpenChange={setShowRepairTicketDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">Manage Repair Ticket</DialogTitle>
              <DialogDescription>
                Update repair status, assign mechanic, and enter cost information
              </DialogDescription>
            </DialogHeader>

            {editingTicket && (
              <form onSubmit={handleSaveTicket} className="space-y-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500 mb-1">Equipment</p>
                  <p className="font-semibold">{editingTicket.equipment_name}</p>
                  <p className="text-sm text-gray-600 mt-2">{editingTicket.description_of_damage}</p>
                  <p className="text-xs text-gray-500 mt-2">
                    Reported by {editingTicket.reported_by_name} on {format(parseISO(editingTicket.reported_date), 'MMM d, yyyy')}
                  </p>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="status">Status *</Label>
                    <Select
                      value={ticketFormData.status}
                      onValueChange={(value) => setTicketFormData({ ...ticketFormData, status: value })}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Reported">Reported</SelectItem>
                        <SelectItem value="Assigned">Assigned</SelectItem>
                        <SelectItem value="Parts Ordered">Parts Ordered</SelectItem>
                        <SelectItem value="Under Repair">Under Repair</SelectItem>
                        <SelectItem value="Awaiting Inspection">Awaiting Inspection</SelectItem>
                        <SelectItem value="Completed">Completed</SelectItem>
                        <SelectItem value="Cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="mechanic">Assigned Mechanic</Label>
                    <Select
                      value={ticketFormData.mechanic_user_id}
                      onValueChange={(value) => setTicketFormData({ ...ticketFormData, mechanic_user_id: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select mechanic" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={null}>No Mechanic Assigned</SelectItem>
                        {mechanics.map((mechanic) => (
                          <SelectItem key={mechanic.id} value={mechanic.id}>
                            {mechanic.display_name || mechanic.full_name || mechanic.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="estimated_time">Estimated Time Out (days)</Label>
                    <Input
                      id="estimated_time"
                      type="number"
                      min="1"
                      value={ticketFormData.estimated_time_out_of_service}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, estimated_time_out_of_service: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="supplier">Parts Supplier</Label>
                    <Select
                      value={ticketFormData.parts_supplier_id}
                      onValueChange={(value) => setTicketFormData({ ...ticketFormData, parts_supplier_id: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select supplier" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={null}>No Supplier</SelectItem>
                        {equipmentSuppliers.map((supplier) => (
                          <SelectItem key={supplier.id} value={supplier.id}>
                            {supplier.business_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="parts_cost">Parts Cost ($)</Label>
                    <Input
                      id="parts_cost"
                      type="number"
                      step="0.01"
                      value={ticketFormData.parts_cost}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, parts_cost: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="labor_cost">Labor Cost ($)</Label>
                    <Input
                      id="labor_cost"
                      type="number"
                      step="0.01"
                      value={ticketFormData.labor_cost}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, labor_cost: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="mileage">Mileage at Repair</Label>
                    <Input
                      id="mileage"
                      type="number"
                      value={ticketFormData.mileage_at_repair}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, mileage_at_repair: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="hours">Hours at Repair</Label>
                    <Input
                      id="hours"
                      type="number"
                      value={ticketFormData.hours_at_repair}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, hours_at_repair: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="completion_date">Completion Date</Label>
                    <Input
                      id="completion_date"
                      type="date"
                      value={ticketFormData.completion_date}
                      onChange={(e) => setTicketFormData({ ...ticketFormData, completion_date: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="repair_details">Repair Details</Label>
                  <Textarea
                    id="repair_details"
                    value={ticketFormData.repair_details}
                    onChange={(e) => setTicketFormData({ ...ticketFormData, repair_details: e.target.value })}
                    placeholder="Describe the repairs performed..."
                    className="h-24"
                  />
                </div>

                {(parseFloat(ticketFormData.parts_cost) > 0 || parseFloat(ticketFormData.labor_cost) > 0) && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-700">Total Repair Cost:</span>
                      <span className="2xl font-bold text-blue-600">
                        ${(parseFloat(ticketFormData.parts_cost || 0) + parseFloat(ticketFormData.labor_cost || 0)).toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowRepairTicketDialog(false);
                      setEditingTicket(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="bg-amber-500 hover:bg-amber-600 text-white"
                  >
                    Save Changes
                  </Button>
                </DialogFooter>
              </form>
            )}
          </DialogContent>
        </Dialog>

        {/* Submit Repair Ticket Dialog (for all users) */}
        <Dialog open={showSubmitRepairDialog} onOpenChange={setShowSubmitRepairDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">Submit Equipment Repair Ticket</DialogTitle>
              <DialogDescription>
                Report equipment damage or issues that need repair
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmitRepairTicket} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="equipment" className="text-sm font-medium">
                  Select Equipment *
                </Label>
                <Select
                  value={submitRepairForm.equipment_id}
                  onValueChange={(value) => setSubmitRepairForm({ ...submitRepairForm, equipment_id: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose equipment" />
                  </SelectTrigger>
                  <SelectContent>
                    {equipment.map((eq) => (
                      <SelectItem key={eq.id} value={eq.id}>
                        {eq.name} - {eq.type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-sm font-medium">
                  Description of Damage/Issue *
                </Label>
                <Textarea
                  id="description"
                  value={submitRepairForm.description_of_damage}
                  onChange={(e) => setSubmitRepairForm({ ...submitRepairForm, description_of_damage: e.target.value })}
                  placeholder="Describe what's wrong with the equipment..."
                  className="h-32"
                  required
                />
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="take_out_of_service"
                  checked={submitRepairForm.take_out_of_service}
                  onCheckedChange={(checked) => setSubmitRepairForm({ ...submitRepairForm, take_out_of_service: checked })}
                />
                <Label htmlFor="take_out_of_service" className="text-sm font-medium cursor-pointer">
                  Equipment should be taken out of service immediately
                </Label>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
                  <div className="text-sm text-amber-800">
                    <p className="font-medium mb-1">Important:</p>
                    <p>If you mark this equipment to be taken out of service, it will be immediately flagged as unavailable until repairs are completed.</p>
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowSubmitRepairDialog(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-red-500 hover:bg-red-600 text-white"
                >
                  Submit Repair Ticket
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Maintenance Record Dialog */}
        <Dialog open={showMaintenanceDialog} onOpenChange={setShowMaintenanceDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">Add Maintenance Record</DialogTitle>
              <DialogDescription>
                Record preventative maintenance or servicing
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveMaintenanceRecord} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maintenance_type">Type *</Label>
                  <Select
                    value={maintenanceFormData.type}
                    onValueChange={(value) => setMaintenanceFormData({ ...maintenanceFormData, type: value })}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Preventative">Preventative</SelectItem>
                      <SelectItem value="Scheduled">Scheduled</SelectItem>
                      <SelectItem value="Inspection">Inspection</SelectItem>
                      <SelectItem value="Greasing">Greasing</SelectItem>
                      <SelectItem value="Oil Change">Oil Change</SelectItem>
                      <SelectItem value="Tire Change">Tire Change</SelectItem>
                      <SelectItem value="DOT Inspection">DOT Inspection</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maintenance_date">Date *</Label>
                  <Input
                    id="maintenance_date"
                    type="date"
                    value={maintenanceFormData.maintenance_date}
                    onChange={(e) => setMaintenanceFormData({ ...maintenanceFormData, maintenance_date: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="mileage_maintenance">Mileage</Label>
                  <Input
                    id="mileage_maintenance"
                    type="number"
                    value={maintenanceFormData.mileage_at_maintenance}
                    onChange={(e) => setMaintenanceFormData({ ...maintenanceFormData, mileage_at_maintenance: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="hours_maintenance">Hours</Label>
                  <Input
                    id="hours_maintenance"
                    type="number"
                    value={maintenanceFormData.hours_at_maintenance}
                    onChange={(e) => setMaintenanceFormData({ ...maintenanceFormData, hours_at_maintenance: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cost">Cost ($)</Label>
                  <Input
                    id="cost"
                    type="number"
                    step="0.01"
                    value={maintenanceFormData.cost}
                    onChange={(e) => setMaintenanceFormData({ ...maintenanceFormData, cost: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  value={maintenanceFormData.description}
                  onChange={(e) => setMaintenanceFormData({ ...maintenanceFormData, description: e.target.value })}
                  placeholder="Describe what was done..."
                  className="h-24"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={maintenanceFormData.notes}
                  onChange={(e) => setMaintenanceFormData({ ...maintenanceFormData, notes: e.target.value })}
                  placeholder="Additional notes..."
                  className="h-20"
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowMaintenanceDialog(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-600 text-white"
                >
                  Save Record
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Scheduled Maintenance Dialog */}
        <Dialog open={showScheduledMaintenanceDialog} onOpenChange={setShowScheduledMaintenanceDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">Schedule Maintenance</DialogTitle>
              <DialogDescription>
                Add a future maintenance task
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveScheduledMaintenance} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="scheduled_date">Date *</Label>
                <Input
                  id="scheduled_date"
                  type="date"
                  value={scheduledMaintenanceForm.date}
                  onChange={(e) => setScheduledMaintenanceForm({ ...scheduledMaintenanceForm, date: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="scheduled_description">Description *</Label>
                <Textarea
                  id="scheduled_description"
                  value={scheduledMaintenanceForm.description}
                  onChange={(e) => setScheduledMaintenanceForm({ ...scheduledMaintenanceForm, description: e.target.value })}
                  placeholder="e.g., Oil change, Tire rotation, Annual inspection"
                  className="h-24"
                  required
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="repeat"
                    checked={scheduledMaintenanceForm.repeat}
                    onCheckedChange={(checked) => setScheduledMaintenanceForm({ 
                      ...scheduledMaintenanceForm, 
                      repeat: checked,
                      frequency_days: checked ? scheduledMaintenanceForm.frequency_days : 30
                    })}
                  />
                  <Label htmlFor="repeat" className="text-sm font-medium cursor-pointer">
                    Repeat this maintenance task
                  </Label>
                </div>

                {scheduledMaintenanceForm.repeat && (
                  <div className="space-y-2 ml-6">
                    <Label htmlFor="frequency">Repeat every (days) *</Label>
                    <Input
                      id="frequency"
                      type="number"
                      min="1"
                      value={scheduledMaintenanceForm.frequency_days}
                      onChange={(e) => setScheduledMaintenanceForm({ ...scheduledMaintenanceForm, frequency_days: parseInt(e.target.value) || 30 })}
                      placeholder="30"
                    />
                    <p className="text-xs text-gray-500">
                      Example: 30 days for monthly, 90 days for quarterly, 365 days for annually
                    </p>
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowScheduledMaintenanceDialog(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-600 text-white"
                >
                  Schedule
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
