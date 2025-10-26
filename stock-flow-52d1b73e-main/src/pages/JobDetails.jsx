import React, { useState, useEffect } from "react";
import { Job } from "@/api/entities";
import { InventoryItem } from "@/api/entities";
import { InventoryConsumption } from "@/api/entities";
import { Crew } from "@/api/entities";
import { Equipment } from "@/api/entities";
import { User } from "@/api/entities";
import { ForemanDailyLog } from "@/api/entities";
import { JobCloseOut } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import {
  ArrowLeft,
  Package,
  DollarSign,
  TrendingDown,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Users,
  Truck,
  AlertTriangle,
  Plus,
  Save,
  FileText,
  Home,
  User as UserIcon,
  Link as LinkIcon,
  Wrench,
  Briefcase,
  ClipboardList,
  CheckCircle2
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format, parseISO, isWithinInterval, startOfDay, endOfDay } from "date-fns";

export default function JobDetails({ currentUser }) {
  const [jobId, setJobId] = useState(null);

  const [job, setJob] = useState(null);
  const [consumptions, setConsumptions] = useState([]);
  const [crew, setCrew] = useState(null);
  const [equipment, setEquipment] = useState([]);
  const [users, setUsers] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [dailyLogs, setDailyLogs] = useState([]);
  const [closeOut, setCloseOut] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showConsumptionForm, setShowConsumptionForm] = useState(false);
  const [selectedItem, setSelectedItem] = useState("");
  const [quantity, setQuantity] = useState(0);
  const [consumptionNotes, setConsumptionNotes] = useState("");
  const [trackingData, setTrackingData] = useState({
    start_date: "",
    end_date: "",
    hours_proposed: 0,
    hours_tracked: 0,
    date_client_expecting: "",
    porta_potty_delivery_date: "",
    porta_potty_pickup_date: "",
    plant_delivery_date: "",
    material_delivery_date: "",
    crew_schedule_delay: "",
  });
  const [isSavingTracking, setIsSavingTracking] = useState(false);
  const [materialQuantities, setMaterialQuantities] = useState({});

  const [showDailyLogForm, setShowDailyLogForm] = useState(false);
  const [dailyLogForm, setDailyLogForm] = useState({
    log_date: format(new Date(), 'yyyy-MM-dd'),
    equipment_needs: false,
    equipment_needs_details: "",
    material_needs: false,
    material_needs_details: "",
    load_list: "",
    daily_goal_accomplished: "",
    designer_assistance_needed: false,
    designer_assistance_details: "",
    finish_as_scheduled: ""
  });
  const [isSavingDailyLog, setIsSavingDailyLog] = useState(false);

  const [showCloseOutForm, setShowCloseOutForm] = useState(false);
  const [closeOutForm, setCloseOutForm] = useState({
    job_complete: false,
    street_cleaned: false,
    house_exterior_cleaned: false,
    tools_materials_removed: false,
    final_photos_taken: false,
    within_estimated_production: false,
    production_rates_why_not: "",
    enough_materials: false,
    system_training_comments: ""
  });
  const [isSavingCloseOut, setIsSavingCloseOut] = useState(false);

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();
  const userPosition = currentUser?.position || '';

  const canEditJob = accessLevel === 'admin' || userPosition.toLowerCase().includes('sales') || userPosition.toLowerCase().includes('design');

  const canSeeSalesPrep = accessLevel === 'admin' || accessLevel === 'manager';

  const canSeeCosts = accessLevel === 'admin' || accessLevel === 'manager';

  const isAssignedForeman = () => {
    if (!currentUser || !job) return false;
    const isForeman = userPosition.toLowerCase().includes('foreman');
    const isAssigned = job.assigned_employee_ids && job.assigned_employee_ids.includes(currentUser.id);
    return isForeman && isAssigned;
  };

  const canSubmitDailyLog = accessLevel === 'admin' || accessLevel === 'manager' || isAssignedForeman();
  const canSubmitCloseOut = accessLevel === 'admin' || accessLevel === 'manager' || isAssignedForeman();


  const loadJobData = async (id) => {
    setIsLoading(true);
    try {
      const jobData = await Job.get(id);
      setJob(jobData);

      await new Promise(resolve => setTimeout(resolve, 50));

      const [equipmentData, inventoryData] = await Promise.all([
        Equipment.list(),
        InventoryItem.list()
      ]);

      setEquipment(equipmentData);
      setInventoryItems(inventoryData);

      if (accessLevel === 'admin' || accessLevel === 'manager') {
        try {
          const usersData = await User.list();
          setUsers(usersData);
        } catch (error) {
          console.warn("Could not load users (permission denied):", error);
          setUsers(currentUser ? [currentUser] : []);
        }
      } else {
        setUsers(currentUser ? [currentUser] : []);
      }

      if (jobData.assigned_crew_id) {
        const crewData = await Crew.get(jobData.assigned_crew_id);
        setCrew(crewData);
      }

      await new Promise(resolve => setTimeout(resolve, 50));

      const [consumptionData, dailyLogsData, closeOutData] = await Promise.all([
        InventoryConsumption.filter({ job_id: id }),
        ForemanDailyLog.filter({ job_id: id }, '-log_date'),
        JobCloseOut.filter({ job_id: id })
      ]);

      setConsumptions(consumptionData);
      setDailyLogs(dailyLogsData);
      setCloseOut(closeOutData && closeOutData.length > 0 ? closeOutData[0] : null);

      if (jobData) {
        setTrackingData({
          start_date: jobData.start_date || "",
          end_date: jobData.end_date || "",
          hours_proposed: jobData.hours_proposed || 0,
          hours_tracked: jobData.hours_tracked || 0,
          date_client_expecting: jobData.date_client_expecting || "",
          porta_potty_delivery_date: jobData.porta_potty_delivery_date || "",
          porta_potty_pickup_date: jobData.porta_potty_pickup_date || "",
          plant_delivery_date: jobData.plant_delivery_date || "",
          material_delivery_date: jobData.material_delivery_date || "",
          crew_schedule_delay: jobData.crew_schedule_delay || "",
        });

        if (jobData.estimated_inventory_items) {
          const initialQuantities = {};
          jobData.estimated_inventory_items.forEach((item, index) => {
            initialQuantities[index] = item.quantity;
          });
          setMaterialQuantities(initialQuantities);
        } else {
          setMaterialQuantities({});
        }
      }

    } catch (error) {
      console.error("Error loading job data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    setJobId(id);
    if (id) {
      const timer = setTimeout(() => {
        loadJobData(id);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, []);

  const isFieldAnswered = (value) => {
    return value && value !== '';
  };

  const getSalesPrepCompletion = (jobData) => {
    if (!jobData) return 'red';
    const fields = [
      jobData.email_signed_agreement,
      jobData.lmn_type_client,
      jobData.round_up_application,
      jobData.subcontractor_prep,
      jobData.paver_pattern_sheet,
      jobData.neighbor_access_requested,
      jobData.neighbor_access_received,
      jobData.dhl_instructions,
      jobData.septic_layout,
      jobData.job_planner,
      jobData.purchase_orders_sent,
      jobData.job_in_lmn_crew_app,
      jobData.plan_printed,
      jobData.site_photos,
      jobData.work_order_copy_project_planner,
      jobData.lmn_status_sold_in_production
    ];

    const answered = fields.filter(f => isFieldAnswered(f)).length;
    const total = fields.length;

    if (answered === 0) return 'red';
    if (answered === total) return 'green';
    return 'orange';
  };

  const getProductionCompletion = (jobData) => {
    if (!jobData) return 'red';

    const fields = [];

    fields.push(!!jobData.start_date);
    fields.push(!!jobData.end_date);
    fields.push(!!jobData.assigned_crew_id);
    fields.push((jobData.assigned_equipment_ids || []).length > 0);
    fields.push((jobData.assigned_employee_ids || []).length > 0);
    fields.push(jobData.scheduled === 'yes');
    fields.push(jobData.foreman_assigned === 'yes');
    fields.push(isFieldAnswered(jobData.subcontractor_coordinated));
    fields.push(isFieldAnswered(jobData.plant_delivery_scheduled));
    fields.push(isFieldAnswered(jobData.plants_ready));
    fields.push(isFieldAnswered(jobData.material_delivery_scheduled));
    fields.push(isFieldAnswered(jobData.porta_potty_ordered));

    if (jobData.neighbor_access_requested === 'yes') {
      fields.push(jobData.neighbor_access_received === 'yes');
    }

    if (jobData.dhl_instructions === 'yes') {
      fields.push(jobData.dhl_ticket_filed === 'Filed' && !!jobData.dhl_clear_date);
    }

    const answered = fields.filter(f => f).length;
    const total = fields.length;

    if (total === 0) return 'red';
    if (answered === 0) return 'red';
    if (answered === total) return 'green';
    return 'orange';
  };

  const getCloseOutCompletion = (jobData) => {
    if (!jobData) return 'red';
    const fields = [
      jobData.project_completion_email_sent,
      jobData.thank_referral_source,
      jobData.thank_you_gift,
      jobData.lmn_prepare_invoice,
      jobData.foreman_feedback_completed,
      jobData.work_orders_archived
    ];

    const answered = fields.filter(f => isFieldAnswered(f)).length;
    const total = fields.length;

    if (answered === 0) return 'red';
    if (answered === total) return 'green';
    return 'orange';
  };

  const CompletionIndicator = ({ status }) => (
    <div className={`w-3 h-3 rounded-full ${
      status === 'green' ? 'bg-green-500' :
      status === 'orange' ? 'bg-orange-500' :
      'bg-red-500'
    }`} />
  );

  const checkScheduled = (startDate, endDate) => {
    return (startDate && endDate) ? "yes" : "no";
  };

  const determineJobStatus = (jobData) => {
    if (!jobData) return 'won_not_ready';

    const salesPrepStatus = getSalesPrepCompletion(jobData);
    const productionStatus = getProductionCompletion(jobData);
    const closeOutStatus = getCloseOutCompletion(jobData);
    const isScheduled = checkScheduled(jobData.start_date, jobData.end_date) === 'yes';

    const endDatePassed = jobData.end_date && new Date(jobData.end_date) < new Date();

    if (salesPrepStatus === 'green' && productionStatus === 'green' && closeOutStatus === 'green' && endDatePassed) {
      return 'archived';
    }

    if (endDatePassed && closeOutStatus !== 'green') {
      return 'close_out';
    }

    if (productionStatus === 'green' && isScheduled) {
      return 'active';
    }

    if (salesPrepStatus === 'green' && !isScheduled) {
      return 'in_production';
    }

    return 'won_not_ready';
  };

  const getDisplayStatusBadge = (jobData) => {
    const calculatedStatus = determineJobStatus(jobData);

    if (calculatedStatus === 'close_out') {
      return { text: 'Close Out', color: 'bg-amber-100 text-amber-800 border-amber-200' };
    }

    if (calculatedStatus === 'active') {
      return { text: 'Active', color: 'bg-green-100 text-green-800 border-green-200' };
    }

    if (calculatedStatus === 'in_production') {
      return { text: 'In Production', color: 'bg-blue-100 text-blue-800 border-blue-200' };
    }

    if (calculatedStatus === 'won_not_ready') {
      return { text: 'Won Not Ready', color: 'bg-gray-100 text-gray-800 border-gray-200' };
    }

    if (calculatedStatus === 'archived') {
      return { text: 'Archived', color: 'bg-slate-100 text-slate-800 border-slate-200' };
    }

    return { text: 'Active', color: 'bg-green-100 text-green-800 border-green-200' };
  };

  const isJobInProgress = (jobData) => {
    if (!jobData || !jobData.start_date || !jobData.end_date) return false;
    const now = new Date();
    const startDate = parseISO(jobData.start_date);
    const endDate = parseISO(jobData.end_date);

    return isWithinInterval(now, { start: startOfDay(startDate), end: endOfDay(endDate) });
  };

  const checkInsufficientStock = () => {
    if (!job || !job.estimated_inventory_items || job.estimated_inventory_items.length === 0) {
      return false;
    }

    return job.estimated_inventory_items.some(estimatedItem => {
      const inventoryItem = inventoryItems.find(item => item.id === estimatedItem.item_id);
      return !inventoryItem || (inventoryItem.quantity < estimatedItem.quantity);
    });
  };

  const handleConsumptionSubmit = async (e) => {
    e.preventDefault();
    if (!selectedItem || quantity <= 0) return;

    const item = inventoryItems.find(i => i.id === selectedItem);
    if (!item) return;

    const consumptionData = {
      item_id: item.id,
      item_name: item.name,
      item_sku: item.sku || "",
      job_id: jobId,
      job_name: job.name,
      quantity: quantity,
      unit: item.unit,
      cost_per_unit: item.cost_per_unit || 0,
      total_cost: quantity * (item.cost_per_unit || 0),
      consumption_date: new Date().toISOString().split('T')[0],
      notes: consumptionNotes
    };

    await InventoryConsumption.create(consumptionData);

    const newQuantity = item.quantity - quantity;
    await InventoryItem.update(item.id, { ...item, quantity: newQuantity });

    setShowConsumptionForm(false);
    setSelectedItem("");
    setQuantity(0);
    setConsumptionNotes("");
    await loadJobData(jobId);
  };

  const handleTrackingUpdate = async () => {
    alert("Project tracking fields are display-only. Please edit the job from the Jobs page to update these fields.");
    return;
  };

  const handleMaterialQuantityUpdate = async (index) => {
    if (!canEditJob) {
      alert("Only administrators and users with 'Sales & Design' position can update estimated quantities.");
      return;
    }

    const updatedItems = [...job.estimated_inventory_items];
    updatedItems[index].quantity = materialQuantities[index];

    await Job.update(jobId, {
      ...job,
      estimated_inventory_items: updatedItems
    });

    await loadJobData(jobId);
  };

  const handleDailyLogSubmit = async (e) => {
    e.preventDefault();

    if (!canSubmitDailyLog) {
      alert("Only foremen assigned to this job or administrators/managers can submit daily logs.");
      return;
    }

    setIsSavingDailyLog(true);
    try {
      const logData = {
        job_id: jobId,
        job_name: job.name,
        log_date: dailyLogForm.log_date,
        foreman_id: currentUser.id,
        foreman_name: currentUser.display_name || currentUser.full_name,
        equipment_needs: dailyLogForm.equipment_needs,
        equipment_needs_details: dailyLogForm.equipment_needs_details || "",
        material_needs: dailyLogForm.material_needs,
        material_needs_details: dailyLogForm.material_needs_details || "",
        load_list: dailyLogForm.load_list || "",
        daily_goal_accomplished: dailyLogForm.daily_goal_accomplished,
        designer_assistance_needed: dailyLogForm.designer_assistance_needed,
        designer_assistance_details: dailyLogForm.designer_assistance_details || "",
        finish_as_scheduled: dailyLogForm.finish_as_scheduled
      };

      await ForemanDailyLog.create(logData);

      setShowDailyLogForm(false);
      setDailyLogForm({
        log_date: format(new Date(), 'yyyy-MM-dd'),
        equipment_needs: false,
        equipment_needs_details: "",
        material_needs: false,
        material_needs_details: "",
        load_list: "",
        daily_goal_accomplished: "",
        designer_assistance_needed: false,
        designer_assistance_details: "",
        finish_as_scheduled: ""
      });

      await loadJobData(jobId);
    } catch (error) {
      console.error("Error submitting daily log:", error);
      alert("Failed to submit daily log. Please try again.");
    } finally {
      setIsSavingDailyLog(false);
    }
  };

  const handleCloseOutSubmit = async (e) => {
    e.preventDefault();

    if (!canSubmitCloseOut) {
      alert("Only administrators, managers, or foremen assigned to this job can submit close-out forms.");
      return;
    }

    setIsSavingCloseOut(true);
    try {
      const closeOutData = {
        job_id: jobId,
        job_name: job.name,
        close_out_date: format(new Date(), 'yyyy-MM-dd'),
        submitted_by: currentUser.id,
        submitted_by_name: currentUser.display_name || currentUser.full_name,
        job_complete: closeOutForm.job_complete,
        street_cleaned: closeOutForm.street_cleaned,
        house_exterior_cleaned: closeOutForm.house_exterior_cleaned,
        tools_materials_removed: closeOutForm.tools_materials_removed,
        final_photos_taken: closeOutForm.final_photos_taken,
        within_estimated_production: closeOutForm.within_estimated_production,
        production_rates_why_not: closeOutForm.production_rates_why_not || "",
        enough_materials: closeOutForm.enough_materials,
        system_training_comments: closeOutForm.system_training_comments || ""
      };

      await JobCloseOut.create(closeOutData);

      setShowCloseOutForm(false);
      await loadJobData(jobId);
    } catch (error) {
      console.error("Error submitting close-out:", error);
      alert("Failed to submit close-out form. Please try again.");
    } finally {
      setIsSavingCloseOut(false);
    }
  };


  const getTotalItemsConsumed = () => {
    return consumptions.reduce((sum, c) => sum + (c.quantity || 0), 0);
  };

  const getTotalCost = () => {
    return consumptions.reduce((sum, c) => sum + (c.total_cost || 0), 0);
  };

  const getTotalEstimatedCost = () => {
    if (!job || !job.estimated_inventory_items) return 0;
    return job.estimated_inventory_items.reduce((sum, item) =>
      sum + (item.quantity * (item.cost_per_unit || 0)), 0
    );
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800 border-green-200';
      case 'in_production': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'won_not_ready': return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'close_out': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'archived': return 'bg-slate-100 text-slate-800 border-slate-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getSalesRepName = (salesRepId) => {
    if (!salesRepId || salesRepId === "none") return "No Sales Rep Assigned";
    const user = users.find(u => u.id === salesRepId);
    return user?.display_name || user?.full_name || "Unknown";
  };

  const getForemanName = (employeeIds) => {
    if (!employeeIds || employeeIds.length === 0) return "No Foreman Assigned";

    const foreman = users.find(u =>
      employeeIds.includes(u.id) &&
      u.position?.toLowerCase().includes('foreman')
    );

    return foreman?.display_name || foreman?.full_name || "No Foreman Assigned";
  };

  const getEmployeeNames = (employeeIds) => {
    if (!employeeIds || employeeIds.length === 0) return ["No Employees Assigned"];

    const names = employeeIds
      .map(empId => {
        const user = users.find(u => u.id === empId);
        return user?.display_name || user?.full_name || null;
      })
      .filter(name => name !== null);

    return names.length > 0 ? names : ["No Employees Assigned"];
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-500">Loading job details...</p>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Briefcase className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-2">Job not found</p>
          <Link to={createPageUrl("Jobs")}>
            <Button variant="outline">Back to Jobs</Button>
          </Link>
        </div>
      </div>
    );
  }

  const displayStatus = getDisplayStatusBadge(job);
  const inProgress = isJobInProgress(job);
  const hasInsufficientStock = checkInsufficientStock();
  const totalCost = getTotalCost();
  const totalEstimatedCost = getTotalEstimatedCost();

  const salesRepName = getSalesRepName(job.assigned_sales_rep_id);
  const foremanName = getForemanName(job.assigned_employee_ids);
  const assignedEmployeeNames = getEmployeeNames(job.assigned_employee_ids);

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6 flex gap-2">
          <Link to={createPageUrl("Jobs")}>
            <Button variant="ghost">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Jobs
            </Button>
          </Link>
          <Link to={createPageUrl("Dashboard")}>
            <Button variant="ghost">
              <Home className="w-4 h-4 mr-2" />
              Home
            </Button>
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-green-700 mb-2">{job.name}</h1>
          {job.description && (
            <p className="text-gray-600">{job.description}</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          <Badge className={`${displayStatus.color} border text-sm px-3 py-1`}>
            {displayStatus.text}
          </Badge>
          {inProgress && (
            <Badge className="bg-blue-100 text-blue-800 border-blue-200 text-sm px-3 py-1">
              In Progress
            </Badge>
          )}
          {hasInsufficientStock && (
            <Badge className="bg-red-100 text-red-800 border-red-200 text-sm px-3 py-1">
              Low Stock
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {canSeeSalesPrep && (
            <Card className="border-none shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Sales Prep</span>
                  <CompletionIndicator status={getSalesPrepCompletion(job)} />
                </div>
              </CardContent>
            </Card>
          )}
          <Card className="border-none shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Production</span>
                <CompletionIndicator status={getProductionCompletion(job)} />
              </div>
            </CardContent>
          </Card>
          <Card className="border-none shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Close Out</span>
                <CompletionIndicator status={getCloseOutCompletion(job)} />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="border-none shadow-md">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Status</p>
                  <Badge className={`${getStatusColor(determineJobStatus(job))} text-sm px-3 py-1 capitalize`}>
                    {determineJobStatus(job).replace(/_/g, ' ')}
                  </Badge>
                </div>
                <div className="p-3 bg-blue-100 rounded-xl">
                  <Briefcase className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Assigned Crew</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {crew ? crew.name : "No Crew"}
                  </p>
                </div>
                <div className="p-3 bg-green-100 rounded-xl">
                  <Users className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          {canSeeCosts && (
            <>
              <Card className="border-none shadow-md">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Estimated Cost</p>
                      <p className="text-2xl font-bold text-gray-900">
                        ${totalEstimatedCost.toFixed(2)}
                      </p>
                    </div>
                    <div className="p-3 bg-purple-100 rounded-xl">
                      <DollarSign className="w-6 h-6 text-purple-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-md">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Total Cost</p>
                      <p className="text-2xl font-bold text-gray-900">${totalCost.toFixed(2)}</p>
                    </div>
                    <div className="p-3 bg-amber-100 rounded-xl">
                      <TrendingDown className="w-6 h-6 text-amber-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-none shadow-md">
              <CardHeader className="border-b border-gray-100 p-6">
                <CardTitle className="text-xl font-bold">Job Information</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                {job.job_type && (
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Job Type</p>
                    <p className="font-medium text-gray-900">{job.job_type}</p>
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium text-gray-500 mb-1">Current Status</p>
                  <Badge className={`${getStatusColor(determineJobStatus(job))} text-sm px-3 py-1 capitalize`}>
                    {determineJobStatus(job).replace(/_/g, ' ')}
                  </Badge>
                </div>
                {job.client && (
                  <div className="flex items-start gap-3">
                    <UserIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-500">Client</p>
                      <p className="font-medium text-gray-900">{job.client}</p>
                    </div>
                  </div>
                )}
                {job.location && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-500">Location</p>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.location)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {job.location}
                      </a>
                    </div>
                  </div>
                )}
                {job.start_date && (
                  <div className="flex items-start gap-3">
                    <CalendarIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-500">Start Date</p>
                      <p className="font-medium text-gray-900">{format(parseISO(job.start_date), 'MMM d, yyyy')}</p>
                    </div>
                  </div>
                )}
                {job.end_date && (
                  <div className="flex items-start gap-3">
                    <CalendarIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-500">End Date</p>
                      <p className="font-medium text-gray-900">{format(parseISO(job.end_date), 'MMM d, yyyy')}</p>
                    </div>
                  </div>
                )}

                {salesRepName && salesRepName !== "No Sales Rep Assigned" && (
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Sales Representative</p>
                    <div className="flex items-center gap-2">
                      <UserIcon className="w-4 h-4 text-purple-400" />
                      <p className="text-gray-900 font-medium">{salesRepName}</p>
                    </div>
                  </div>
                )}

                {foremanName && foremanName !== "No Foreman Assigned" && (
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Foreman</p>
                    <div className="flex items-center gap-2">
                      <UserIcon className="w-4 h-4 text-blue-400" />
                      <p className="text-gray-900 font-medium">{foremanName}</p>
                    </div>
                  </div>
                )}

                {crew && (
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Assigned Crew</p>
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-gray-400" />
                      <p className="text-gray-900">{crew.name}</p>
                    </div>
                  </div>
                )}

                {assignedEmployeeNames.length > 0 && assignedEmployeeNames[0] !== "No Employees Assigned" && (
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-2">Assigned Employees</p>
                    <div className="flex flex-wrap gap-2">
                      {assignedEmployeeNames.map((name, index) => (
                        <Badge key={index} variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                          {name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {job.assigned_equipment_ids && job.assigned_equipment_ids.length > 0 && (
                  <div className="flex items-start gap-3">
                    <Wrench className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-gray-500">Assigned Equipment</p>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {job.assigned_equipment_ids.map((eqId) => {
                          const eq = equipment.find((e) => e.id === eqId);
                          return eq && (
                            <Badge key={eqId} variant="outline" className="bg-gray-50">
                              {eq.name}
                            </Badge>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {job.work_order_link && (
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Work Order</p>
                    <a
                      href={job.work_order_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-blue-600 hover:underline"
                    >
                      <LinkIcon className="w-4 h-4" />
                      View Work Order
                    </a>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-none shadow-md">
              <CardHeader className="border-b border-gray-100 p-6">
                <CardTitle className="text-xl font-bold">Project & Resource Tracking (Read Only)</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Start Date</label>
                      <Input
                        type="date"
                        value={trackingData.start_date || ""}
                        disabled
                        className="border-gray-300 bg-gray-50 cursor-not-allowed"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">End Date</label>
                      <Input
                        type="date"
                        value={trackingData.end_date || ""}
                        disabled
                        className="border-gray-300 bg-gray-50 cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Hours Proposed</label>
                      <Input
                        type="number"
                        value={trackingData.hours_proposed}
                        disabled
                        className="border-gray-300 bg-gray-50 cursor-not-allowed"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Hours Tracked</label>
                      <Input
                        type="number"
                        value={trackingData.hours_tracked}
                        disabled
                        className="border-gray-300 bg-gray-50 cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Date Client Expecting</label>
                    <Input
                      type="date"
                      value={trackingData.date_client_expecting}
                      disabled
                      className="border-gray-300 bg-gray-50 cursor-not-allowed"
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Porta Potty Delivery</label>
                      <Input
                        type="date"
                        value={trackingData.porta_potty_delivery_date}
                        disabled
                        className="border-gray-300 bg-gray-50 cursor-not-allowed"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Porta Potty Pickup</label>
                      <Input
                        type="date"
                        value={trackingData.porta_potty_pickup_date}
                        disabled
                        className="border-gray-300 bg-gray-50 cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Plant Delivery Date</label>
                      <Input
                        type="date"
                        value={trackingData.plant_delivery_date}
                        disabled
                        className="border-gray-300 bg-gray-50 cursor-not-allowed"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Material Delivery Date</label>
                      <Input
                        type="date"
                        value={trackingData.material_delivery_date}
                        disabled
                        className="border-gray-300 bg-gray-50 cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Crew Schedule Delay</label>
                    <Input
                      type="text"
                      value={trackingData.crew_schedule_delay}
                      disabled
                      placeholder="No delays recorded"
                      className="border-gray-300 bg-gray-50 cursor-not-allowed"
                    />
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
                    <p className="text-sm text-blue-800">
                      To edit these fields, please use the Edit Job form from the Jobs page.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-md">
              <CardHeader className="border-b border-gray-100 p-6 flex flex-row items-center justify-between">
                <CardTitle className="text-xl font-bold">Inventory Consumption</CardTitle>
                <Button
                  onClick={() => setShowConsumptionForm(!showConsumptionForm)}
                  className="bg-amber-500 hover:bg-amber-600 text-white"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Record Consumption
                </Button>
              </CardHeader>
              <CardContent className="p-6">
                {showConsumptionForm && (
                  <form onSubmit={handleConsumptionSubmit} className="mb-6 p-4 bg-gray-50 rounded-lg">
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium text-gray-700 mb-2 block">Select Item</label>
                        <Select value={selectedItem} onValueChange={setSelectedItem}>
                          <SelectTrigger className="border-gray-300">
                            <SelectValue placeholder="Choose inventory item" />
                          </SelectTrigger>
                          <SelectContent>
                            {inventoryItems.map(item => (
                              <SelectItem key={item.id} value={item.id}>
                                {item.name} - {item.quantity} {item.unit} available
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700 mb-2 block">Quantity</label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={quantity}
                          onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                          placeholder="Enter quantity"
                          className="border-gray-300"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-700 mb-2 block">Notes (Optional)</label>
                        <Input
                          value={consumptionNotes}
                          onChange={(e) => setConsumptionNotes(e.target.value)}
                          placeholder="Add any notes..."
                          className="border-gray-300"
                        />
                      </div>
                      <div className="flex gap-3">
                        <Button type="submit" disabled={!selectedItem || quantity <= 0} className="flex-1 bg-green-600 hover:bg-green-700">
                          Record
                        </Button>
                        <Button type="button" variant="outline" onClick={() => setShowConsumptionForm(false)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </form>
                )}

                <div className="space-y-3">
                  {consumptions.length === 0 ? (
                    <p className="text-center text-gray-500 py-8">No consumption records yet</p>
                  ) : (
                    consumptions.map((consumption) => (
                      <div key={consumption.id} className="p-4 bg-white border border-gray-200 rounded-lg">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-semibold text-gray-900">{consumption.item_name}</p>
                            <p className="text-sm text-gray-500">SKU: {consumption.item_sku || 'N/A'}</p>
                          </div>
                          {canSeeCosts && (
                            <p className="font-semibold text-green-600">${(consumption.total_cost || 0).toFixed(2)}</p>
                          )}
                        </div>
                        <div className="text-sm text-gray-600">
                          <p>Quantity: {consumption.quantity} {consumption.unit}</p>
                          <p>Date: {consumption.consumption_date ? format(parseISO(consumption.consumption_date), 'MMM d, yyyy') : 'N/A'}</p>
                          {consumption.notes && (
                            <p className="mt-1 italic">Note: {consumption.notes}</p>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-md">
              <CardHeader className="border-b border-gray-100 p-6 flex flex-row items-center justify-between">
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                  <ClipboardList className="w-6 h-6 text-blue-600" />
                  Foreman Daily Logs
                </CardTitle>
                {canSubmitDailyLog && (
                  <Button
                    onClick={() => setShowDailyLogForm(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Submit Daily Log
                  </Button>
                )}
              </CardHeader>
              <CardContent className="p-6">
                {dailyLogs.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No daily logs submitted yet</p>
                ) : (
                  <div className="space-y-4">
                    {dailyLogs.map((log) => (
                      <div key={log.id} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <p className="font-semibold text-gray-900">
                              {format(parseISO(log.log_date), 'EEEE, MMMM d, yyyy')}
                            </p>
                            <p className="text-sm text-gray-600">Submitted by: {log.foreman_name}</p>
                          </div>
                          <div className="flex gap-2">
                            {log.daily_goal_accomplished === 'yes' && (
                              <Badge className="bg-green-500 text-white">Goal Met</Badge>
                            )}
                            {log.finish_as_scheduled === 'no' && (
                              <Badge className="bg-amber-500 text-white">Behind Schedule</Badge>
                            )}
                          </div>
                        </div>

                        <div className="space-y-3 text-sm">
                          {log.equipment_needs && (
                            <div className="bg-amber-50 border border-amber-200 rounded p-3">
                              <p className="font-medium text-amber-900 mb-1">⚠️ Equipment Needed for Tomorrow:</p>
                              <p className="text-gray-700">{log.equipment_needs_details || "Not specified"}</p>
                            </div>
                          )}

                          {log.material_needs && (
                            <div className="bg-blue-50 border border-blue-200 rounded p-3">
                              <p className="font-medium text-blue-900 mb-1">📦 Materials Needed for Tomorrow:</p>
                              <p className="text-gray-700">{log.material_needs_details || "Not specified"}</p>
                            </div>
                          )}

                          {log.load_list && (
                            <div className="bg-green-50 border border-green-200 rounded p-3">
                              <p className="font-medium text-green-900 mb-1">📋 Load List for Tomorrow:</p>
                              <p className="text-gray-700 whitespace-pre-wrap">{log.load_list}</p>
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-200">
                            <div>
                              <p className="text-gray-600">Daily Goal Accomplished:</p>
                              <p className="font-medium text-gray-900">{log.daily_goal_accomplished === 'yes' ? '✓ Yes' : '✗ No'}</p>
                            </div>
                            <div>
                              <p className="text-gray-600">Will Finish as Scheduled:</p>
                              <p className="font-medium text-gray-900">{log.finish_as_scheduled === 'yes' ? '✓ Yes' : '✗ No'}</p>
                            </div>
                          </div>

                          {log.designer_assistance_needed && (
                            <div className="bg-purple-50 border border-purple-200 rounded p-3 mt-2">
                              <p className="font-medium text-purple-900 mb-1">🎨 Designer Assistance Needed:</p>
                              <p className="text-gray-700">{log.designer_assistance_details || "Not specified"}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-none shadow-md">
              <CardHeader className="border-b border-gray-100 p-6 flex flex-row items-center justify-between">
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-6 h-6 text-green-600" />
                  Project Completion Close Out
                </CardTitle>
                {canSubmitCloseOut && !closeOut && (
                  <Button
                    onClick={() => setShowCloseOutForm(true)}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Complete Close Out
                  </Button>
                )}
              </CardHeader>
              <CardContent className="p-6">
                {!closeOut ? (
                  <p className="text-center text-gray-500 py-8">Close out form not submitted yet</p>
                ) : (
                  <div className="space-y-4">
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="font-semibold text-gray-900">
                            Submitted on {format(parseISO(closeOut.close_out_date), 'MMMM d, yyyy')}
                          </p>
                          <p className="text-sm text-gray-600">By: {closeOut.submitted_by_name}</p>
                        </div>
                        <Badge className="bg-green-600 text-white">Complete</Badge>
                      </div>

                      <div className="grid md:grid-cols-2 gap-4 mt-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            {closeOut.job_complete ? (
                              <CheckCircle2 className="w-5 h-5 text-green-600" />
                            ) : (
                              <AlertTriangle className="w-5 h-5 text-red-600" />
                            )}
                            <span className="text-sm">Job Complete</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {closeOut.street_cleaned ? (
                              <CheckCircle2 className="w-5 h-5 text-green-600" />
                            ) : (
                              <AlertTriangle className="w-5 h-5 text-red-600" />
                            )}
                            <span className="text-sm">Street Cleaned</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {closeOut.house_exterior_cleaned ? (
                              <CheckCircle2 className="w-5 h-5 text-green-600" />
                            ) : (
                              <AlertTriangle className="w-5 h-5 text-red-600" />
                            )}
                            <span className="text-sm">House Exterior Cleaned</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {closeOut.tools_materials_removed ? (
                              <CheckCircle2 className="w-5 h-5 text-green-600" />
                            ) : (
                              <AlertTriangle className="w-5 h-5 text-red-600" />
                            )}
                            <span className="text-sm">Tools/Materials Removed</span>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            {closeOut.final_photos_taken ? (
                              <CheckCircle2 className="w-5 h-5 text-green-600" />
                            ) : (
                              <AlertTriangle className="w-5 h-5 text-red-600" />
                            )}
                            <span className="text-sm">Final Photos Taken (5+)</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {closeOut.within_estimated_production ? (
                              <CheckCircle2 className="w-5 h-5 text-green-600" />
                            ) : (
                              <AlertTriangle className="w-5 h-5 text-red-600" />
                            )}
                            <span className="text-sm">Within Production Estimate</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {closeOut.enough_materials ? (
                              <CheckCircle2 className="w-5 h-5 text-green-600" />
                            ) : (
                              <AlertTriangle className="w-5 h-5 text-red-600" />
                            )}
                            <span className="text-sm">Enough Materials</span>
                          </div>
                        </div>
                      </div>

                      {!closeOut.within_estimated_production && closeOut.production_rates_why_not && (
                        <div className="mt-4 bg-amber-50 border border-amber-200 rounded p-3">
                          <p className="font-medium text-amber-900 mb-1">Why production rates weren't met:</p>
                          <p className="text-gray-700">{closeOut.production_rates_why_not}</p>
                        </div>
                      )}

                      {closeOut.system_training_comments && (
                        <div className="mt-4 bg-blue-50 border border-blue-200 rounded p-3">
                          <p className="font-medium text-blue-900 mb-1">System/Training Improvement Comments:</p>
                          <p className="text-gray-700 whitespace-pre-wrap">{closeOut.system_training_comments}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div>
            <Card className="border-none shadow-md">
              <CardHeader className="border-b border-gray-100 p-6">
                <CardTitle className="text-xl font-bold">Estimated Materials</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                {!job.estimated_inventory_items || job.estimated_inventory_items.length === 0 ? (
                  <div className="text-center py-8">
                    <AlertTriangle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No materials estimated</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {job.estimated_inventory_items.map((item, index) => {
                      const inventoryItem = inventoryItems.find(i => i.id === item.item_id);
                      const currentQuantity = inventoryItem?.quantity || 0;
                      const isInsufficient = currentQuantity < item.quantity;

                      return (
                        <div key={index} className={`p-4 rounded-lg border ${isInsufficient ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-white'}`}>
                          <div className="mb-3">
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="font-semibold text-gray-900">{item.item_name}</p>
                                <p className="text-xs text-gray-500">SKU: {item.item_sku || 'N/A'}</p>
                              </div>
                              {isInsufficient && (
                                <Badge className="bg-red-500 text-white text-xs">
                                  Low Stock
                                </Badge>
                              )}
                            </div>
                          </div>

                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Estimated:</span>
                              <span className="font-medium">{item.quantity} {item.unit}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Available:</span>
                              <span className={`font-medium ${isInsufficient ? 'text-red-600' : 'text-green-600'}`}>
                                {currentQuantity} {item.unit}
                              </span>
                            </div>
                            {canSeeCosts && (
                              <div className="flex justify-between">
                                <span className="text-gray-600">Cost:</span>
                                <span className="font-medium">${(item.quantity * (item.cost_per_unit || 0)).toFixed(2)}</span>
                              </div>
                            )}
                          </div>

                          {canEditJob && (
                            <div className="mt-3 pt-3 border-t border-gray-200">
                              <div className="flex gap-2">
                                <Input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={materialQuantities[index] !== undefined ? materialQuantities[index] : item.quantity}
                                  onChange={(e) => setMaterialQuantities({
                                    ...materialQuantities,
                                    [index]: parseFloat(e.target.value) || 0
                                  })}
                                  className="flex-1 text-sm"
                                />
                                <Button
                                  size="sm"
                                  onClick={() => handleMaterialQuantityUpdate(index)}
                                  className="bg-blue-600 hover:bg-blue-700"
                                >
                                  Update
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Dialog open={showDailyLogForm} onOpenChange={setShowDailyLogForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Foreman Daily Log</DialogTitle>
            <DialogDescription>
              Record daily progress, needs for tomorrow, and any assistance required
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleDailyLogSubmit}>
            <div className="space-y-6 py-4">
              <div className="space-y-2">
                <label htmlFor="log_date" className="text-sm font-medium text-gray-700">Log Date <span className="text-red-500">*</span></label>
                <Input
                  id="log_date"
                  type="date"
                  value={dailyLogForm.log_date}
                  onChange={(e) => setDailyLogForm({ ...dailyLogForm, log_date: e.target.value })}
                  required
                  className="border-gray-300"
                />
              </div>

              <div className="border-t border-gray-200 pt-4">
                <h3 className="font-semibold text-gray-900 mb-4">Tomorrow's Needs</h3>

                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Checkbox
                        id="equipment_needs"
                        checked={dailyLogForm.equipment_needs}
                        onCheckedChange={(checked) => setDailyLogForm({ ...dailyLogForm, equipment_needs: checked })}
                      />
                      <label htmlFor="equipment_needs" className="text-sm font-medium text-gray-700">
                        Do you have equipment needs for tomorrow?
                      </label>
                    </div>
                    {dailyLogForm.equipment_needs && (
                      <Textarea
                        value={dailyLogForm.equipment_needs_details}
                        onChange={(e) => setDailyLogForm({ ...dailyLogForm, equipment_needs_details: e.target.value })}
                        placeholder="List equipment needed..."
                        className="h-20 border-gray-300"
                      />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Checkbox
                        id="material_needs"
                        checked={dailyLogForm.material_needs}
                        onCheckedChange={(checked) => setDailyLogForm({ ...dailyLogForm, material_needs: checked })}
                      />
                      <label htmlFor="material_needs" className="text-sm font-medium text-gray-700">
                        Do you have non-inventory material needs for tomorrow?
                      </label>
                    </div>
                    {dailyLogForm.material_needs && (
                      <Textarea
                        value={dailyLogForm.material_needs_details}
                        onChange={(e) => setDailyLogForm({ ...dailyLogForm, material_needs_details: e.target.value })}
                        placeholder="List materials needed..."
                        className="h-20 border-gray-300"
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="load_list" className="text-sm font-medium text-gray-700">
                      What is on your load list for the morning?
                    </label>
                    <Textarea
                      id="load_list"
                      value={dailyLogForm.load_list}
                      onChange={(e) => setDailyLogForm({ ...dailyLogForm, load_list: e.target.value })}
                      placeholder="List items to load in the morning..."
                      className="h-24 border-gray-300"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <h3 className="font-semibold text-gray-900 mb-4">Today's Progress</h3>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="daily_goal_accomplished" className="text-sm font-medium text-gray-700">
                      Did you accomplish your daily goal? <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={dailyLogForm.daily_goal_accomplished}
                      onValueChange={(value) => setDailyLogForm({ ...dailyLogForm, daily_goal_accomplished: value })}
                      required
                    >
                      <SelectTrigger className="border-gray-300" id="daily_goal_accomplished">
                        <SelectValue placeholder="Select answer" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="yes">Yes</SelectItem>
                        <SelectItem value="no">No</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Checkbox
                        id="designer_assistance"
                        checked={dailyLogForm.designer_assistance_needed}
                        onCheckedChange={(checked) => setDailyLogForm({ ...dailyLogForm, designer_assistance_needed: checked })}
                      />
                      <label htmlFor="designer_assistance" className="text-sm font-medium text-gray-700">
                        Do you need assistance from the Designer?
                      </label>
                    </div>
                    {dailyLogForm.designer_assistance_needed && (
                      <Textarea
                        value={dailyLogForm.designer_assistance_details}
                        onChange={(e) => setDailyLogForm({ ...dailyLogForm, designer_assistance_details: e.target.value })}
                        placeholder="Describe what assistance is needed..."
                        className="h-20 border-gray-300"
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="finish_as_scheduled" className="text-sm font-medium text-gray-700">
                      Will you finish as scheduled? <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={dailyLogForm.finish_as_scheduled}
                      onValueChange={(value) => setDailyLogForm({ ...dailyLogForm, finish_as_scheduled: value })}
                      required
                    >
                      <SelectTrigger className="border-gray-300" id="finish_as_scheduled">
                        <SelectValue placeholder="Select answer" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="yes">Yes</SelectItem>
                        <SelectItem value="no">No</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDailyLogForm(false)}
                disabled={isSavingDailyLog}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSavingDailyLog || !dailyLogForm.daily_goal_accomplished || !dailyLogForm.finish_as_scheduled}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isSavingDailyLog ? 'Saving...' : 'Submit Log'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={showCloseOutForm} onOpenChange={setShowCloseOutForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Project Completion Close Out</DialogTitle>
            <DialogDescription>
              Final checklist and feedback for project completion
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCloseOutSubmit}>
            <div className="space-y-6 py-4">
              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900">Completion Checklist</h3>

                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="job_complete"
                      checked={closeOutForm.job_complete}
                      onCheckedChange={(checked) => setCloseOutForm({ ...closeOutForm, job_complete: checked })}
                    />
                    <label htmlFor="job_complete" className="text-sm text-gray-700">
                      Is the job complete?
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="street_cleaned"
                      checked={closeOutForm.street_cleaned}
                      onCheckedChange={(checked) => setCloseOutForm({ ...closeOutForm, street_cleaned: checked })}
                    />
                    <label htmlFor="street_cleaned" className="text-sm text-gray-700">
                      Has the street been cleaned and blown off?
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="house_exterior_cleaned"
                      checked={closeOutForm.house_exterior_cleaned}
                      onCheckedChange={(checked) => setCloseOutForm({ ...closeOutForm, house_exterior_cleaned: checked })}
                    />
                    <label htmlFor="house_exterior_cleaned" className="text-sm text-gray-700">
                      Has the house exterior been cleaned off?
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="tools_materials_removed"
                      checked={closeOutForm.tools_materials_removed}
                      onCheckedChange={(checked) => setCloseOutForm({ ...closeOutForm, tools_materials_removed: checked })}
                    />
                    <label htmlFor="tools_materials_removed" className="text-sm text-gray-700">
                      All tools and materials have been removed from the site?
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="final_photos_taken"
                      checked={closeOutForm.final_photos_taken}
                      onCheckedChange={(checked) => setCloseOutForm({ ...closeOutForm, final_photos_taken: checked })}
                    />
                    <label htmlFor="final_photos_taken" className="text-sm text-gray-700">
                      At least 5 final photos have been taken with no tools or equipment in the photos?
                    </label>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <h3 className="font-semibold text-gray-900 mb-4">Production & Materials</h3>

                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Checkbox
                        id="within_estimated_production"
                        checked={closeOutForm.within_estimated_production}
                        onCheckedChange={(checked) => setCloseOutForm({ ...closeOutForm, within_estimated_production: checked })}
                      />
                      <label htmlFor="within_estimated_production" className="text-sm text-gray-700">
                        Did you complete the project within the estimated production rates?
                      </label>
                    </div>
                    {!closeOutForm.within_estimated_production && (
                      <Textarea
                        value={closeOutForm.production_rates_why_not}
                        onChange={(e) => setCloseOutForm({ ...closeOutForm, production_rates_why_not: e.target.value })}
                        placeholder="If no, why did it take longer than estimated?"
                        className="h-20 border-gray-300"
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="enough_materials"
                      checked={closeOutForm.enough_materials}
                      onCheckedChange={(checked) => setCloseOutForm({ ...closeOutForm, enough_materials: checked })}
                    />
                    <label htmlFor="enough_materials" className="text-sm text-gray-700">
                      Did you have enough materials?
                    </label>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <div className="space-y-2">
                  <label htmlFor="system_training_comments" className="text-sm font-medium text-gray-700">
                    Comments on how systems or training could be improved in relation to this job:
                  </label>
                  <Textarea
                    id="system_training_comments"
                    value={closeOutForm.system_training_comments}
                    onChange={(e) => setCloseOutForm({ ...closeOutForm, system_training_comments: e.target.value })}
                    placeholder="Share any insights or suggestions..."
                    className="h-24 border-gray-300"
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCloseOutForm(false)}
                disabled={isSavingCloseOut}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSavingCloseOut}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {isSavingCloseOut ? 'Saving...' : 'Submit Close Out'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}