
import React, { useState, useEffect, useCallback } from "react";
import { Job } from "@/api/entities";
import { Crew } from "@/api/entities";
import { Equipment } from "@/api/entities";
import { User } from "@/api/entities";
import { InventoryItem } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Plus,
  Search,
  Briefcase,
  Calendar,
  MapPin,
  User as UserIcon,
  Users,
  Link as LinkIcon,
  Pencil,
  Trash2,
  Save,
  X,
  MessageSquare
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format, parseISO, isWithinInterval, startOfDay, endOfDay } from "date-fns";

export default function JobsPage({ currentUser }) {
  const [jobs, setJobs] = useState([]);
  const [filteredJobs, setFilteredJobs] = useState([]);
  const [crews, setCrews] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [users, setUsers] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("active");
  const [formActiveTab, setFormActiveTab] = useState("basic");
  const [selectedInventoryItem, setSelectedInventoryItem] = useState("");
  const [estimatedQuantity, setEstimatedQuantity] = useState(0);
  const [editingNoteField, setEditingNoteField] = useState(null);
  const [tempNote, setTempNote] = useState("");
  const [isPhoneView, setIsPhoneView] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    job_type: "",
    status: "won_not_ready",
    start_date: "",
    end_date: "",
    client: "",
    location: "",
    work_order_link: "",
    assigned_sales_rep_id: "none",
    assigned_crew_id: "none",
    assigned_equipment_ids: [],
    assigned_employee_ids: [],
    estimated_inventory_items: [],
    is_archived: false,
    hours_proposed: 0,
    hours_tracked: 0,
    date_client_expecting: "",
    scheduled: "no",
    foreman_assigned: "no",
    porta_potty_delivery_date: "",
    porta_potty_pickup_date: "",
    plant_delivery_date: "",
    material_delivery_date: "",
    crew_schedule_delay: "",
    email_signed_agreement: "",
    email_signed_agreement_note: "",
    lmn_type_client: "",
    lmn_type_client_note: "",
    round_up_application: "",
    round_up_application_note: "",
    subcontractor_prep: "",
    subcontractor_prep_note: "",
    paver_pattern_sheet: "",
    paver_pattern_sheet_note: "",
    neighbor_access_requested: "",
    neighbor_access_requested_note: "",
    neighbor_access_received: "",
    neighbor_access_received_note: "",
    dhl_instructions: "",
    dhl_instructions_note: "",
    dhl_ticket_filed: "",
    dhl_clear_date: "",
    septic_layout: "",
    septic_layout_note: "",
    job_planner: "",
    job_planner_note: "",
    purchase_orders_sent: "",
    purchase_orders_sent_note: "",
    job_in_lmn_crew_app: "",
    job_in_lmn_crew_app_note: "",
    plan_printed: "",
    plan_printed_note: "",
    site_photos: "",
    site_photos_note: "",
    work_order_copy_project_planner: "",
    work_order_copy_project_planner_note: "",
    lmn_status_sold_in_production: "",
    lmn_status_sold_in_production_note: "",
    subcontractor_coordinated: "",
    subcontractor_coordinated_note: "",
    plant_delivery_scheduled: "",
    plant_delivery_scheduled_note: "",
    plants_ready: "",
    plants_ready_note: "",
    material_delivery_scheduled: "",
    material_delivery_scheduled_note: "",
    porta_potty_ordered: "",
    porta_potty_ordered_note: "",
    project_completion_email_sent: "",
    project_completion_email_sent_note: "",
    thank_referral_source: "",
    thank_referral_source_note: "",
    thank_you_gift: "",
    thank_you_gift_note: "",
    lmn_prepare_invoice: "",
    lmn_prepare_invoice_note: "",
    foreman_feedback_completed: "",
    foreman_feedback_completed_note: "",
    work_orders_archived: "",
    work_orders_archived_note: ""
  });

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();
  const userPosition = currentUser?.position || '';

  const canEdit = accessLevel === 'admin';
  const canSeeCosts = accessLevel === 'admin' || accessLevel === 'manager';

  // Phone view detection
  useEffect(() => {
    const checkPhoneView = () => {
      setIsPhoneView(window.innerWidth < 768);
    };

    checkPhoneView();
    window.addEventListener('resize', checkPhoneView);

    return () => window.removeEventListener('resize', checkPhoneView);
  }, []);

  // Set default active tab based on user role and view
  useEffect(() => {
    if (accessLevel === 'user') {
      setActiveTab('active');
    } else if (accessLevel === 'manager' && isPhoneView && activeTab === 'won_not_ready') {
      setActiveTab('in_production');
    }
  }, [accessLevel, isPhoneView, activeTab]);

  useEffect(() => {
    // Add slight delay to avoid race conditions
    const timer = setTimeout(() => {
      loadData();
    }, 150);
    
    return () => clearTimeout(timer);
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [jobsData, crewsData, equipmentData, inventoryData] = await Promise.all([
        Job.list("start_date"),
        Crew.list(),
        Equipment.list(),
        InventoryItem.list()
      ]);

      setJobs(jobsData);
      setCrews(crewsData);
      setEquipment(equipmentData);
      setInventoryItems(inventoryData);

      if (accessLevel === 'admin') {
        try {
          await new Promise(resolve => setTimeout(resolve, 100));
          const usersData = await User.list();
          setUsers(usersData);
        } catch (userError) {
          console.warn("Could not load users:", userError);
          setUsers([]);
        }
      } else {
        setUsers([]);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Filter users for job assignment - only Landscape division
  const getAssignableEmployees = () => {
    return users.filter(user => {
      const isLandscape = user.divisions && user.divisions.includes('Landscape');
      return isLandscape;
    });
  };

  const isFieldAnswered = (value) => {
    return value && value !== '';
  };

  const getSalesPrepCompletion = (jobData) => {
    const fields = [
      jobData.email_signed_agreement,
      jobData.lmn_type_client,
      jobData.round_up_application,
      jobData.subcontractor_prep,
      jobData.paver_pattern_sheet,
      jobData.neighbor_access_requested,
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

    const answered = fields.filter((f) => isFieldAnswered(f)).length;
    const total = fields.length;

    if (answered === 0) return 'red';
    if (answered === total) return 'green';
    return 'orange';
  };

  const getProductionCompletion = (jobData) => {
    if (!jobData) return 'red';
    
    const fields = [];

    // Core production readiness fields
    fields.push(!!jobData.start_date);
    fields.push(!!jobData.end_date);
    fields.push((jobData.assigned_equipment_ids || []).length > 0);
    fields.push((jobData.assigned_employee_ids || []).length > 0);
    fields.push(jobData.scheduled === 'yes');
    fields.push(jobData.foreman_assigned === 'yes');
    fields.push(isFieldAnswered(jobData.subcontractor_coordinated));
    fields.push(isFieldAnswered(jobData.plant_delivery_scheduled));
    fields.push(isFieldAnswered(jobData.plants_ready));
    fields.push(isFieldAnswered(jobData.material_delivery_scheduled));
    fields.push(isFieldAnswered(jobData.porta_potty_ordered));

    // Conditional field: neighbor_access_received
    // Only applies if neighbor access was requested
    if (jobData.neighbor_access_requested === 'yes') {
      fields.push(jobData.neighbor_access_received === 'yes');
    }

    // Conditional field: DHL ticket status
    // Only applies if DHL instructions were explicitly 'yes' from Sales Prep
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
    const fields = [
      jobData.project_completion_email_sent,
      jobData.thank_referral_source,
      jobData.thank_you_gift,
      jobData.lmn_prepare_invoice,
      jobData.foreman_feedback_completed,
      jobData.work_orders_archived
    ];

    const answered = fields.filter((f) => isFieldAnswered(f)).length;
    const total = fields.length;

    if (answered === 0) return 'red';
    if (answered === total) return 'green';
    return 'orange';
  };

  const checkScheduled = (startDate, endDate) => {
    return startDate && endDate ? "yes" : "no";
  };

  const checkForeman = (employeeIds) => {
    if (!employeeIds || employeeIds.length === 0) return "no";

    const hasForeman = employeeIds.some((empId) => {
      const user = users.find((u) => u.id === empId);
      return user?.position?.toLowerCase().includes('foreman');
    });

    return hasForeman ? "yes" : "no";
  };

  const determineJobStatus = (jobData) => {
    const salesPrepStatus = getSalesPrepCompletion(jobData);
    const productionStatus = getProductionCompletion(jobData);
    const closeOutStatus = getCloseOutCompletion(jobData);
    const isScheduled = checkScheduled(jobData.start_date, jobData.end_date) === 'yes';

    const endDatePassed = jobData.end_date && new Date(jobData.end_date) < new Date();

    if (closeOutStatus === 'green' && endDatePassed) {
      return 'completed';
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

  const filterJobs = useCallback(() => {
    let filtered = jobs;

    filtered = filtered.map((job) => ({
      ...job,
      _calculatedStatus: determineJobStatus(job)
    }));

    if (activeTab === "won_not_ready") {
      filtered = filtered.filter((j) => j._calculatedStatus === 'won_not_ready');
    } else if (activeTab === "in_production") {
      filtered = filtered.filter((j) => j._calculatedStatus === 'in_production');
    } else if (activeTab === "active") {
      filtered = filtered.filter((j) => j._calculatedStatus === 'active');
    } else if (activeTab === "close_out") {
      filtered = filtered.filter((j) => j._calculatedStatus === 'close_out');
    } else if (activeTab === "completed") {
      filtered = filtered.filter((j) => j._calculatedStatus === 'completed');
    }

    if (searchTerm) {
      filtered = filtered.filter((j) =>
        j.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        j.client?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        j.location?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (activeTab === "active" && statusFilter !== "all") {
      filtered = filtered.filter((j) => j.status === statusFilter);
    }

    setFilteredJobs(filtered);
  }, [jobs, searchTerm, statusFilter, activeTab, users]); // Changed dependency from teamMemberProfiles to users

  useEffect(() => {
    filterJobs();
  }, [filterJobs]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!canEdit) {
      alert("Only administrators can edit jobs.");
      return;
    }

    setIsSaving(true);

    try {
      const scheduledValue = checkScheduled(formData.start_date, formData.end_date);
      const foremanValue = checkForeman(formData.assigned_employee_ids);

      // Auto-set neighbor_access_received based on neighbor_access_requested
      let neighborAccessReceived = formData.neighbor_access_received;
      if (formData.neighbor_access_requested !== 'yes') {
        neighborAccessReceived = 'na'; // If not requested, then received is not applicable
      } else if (!neighborAccessReceived || neighborAccessReceived === 'na') {
        // If requested is 'yes' but received is unset, 'na', default to 'no' to signal needing action
        neighborAccessReceived = 'no';
      }

      // Auto-set dhl_ticket_filed based on dhl_instructions
      let dhlTicketFiled = formData.dhl_ticket_filed;
      let dhlClearDate = formData.dhl_clear_date;

      if (formData.dhl_instructions === 'yes') { // If DHL instructions are present/needed from Sales Prep
        if (!dhlTicketFiled || dhlTicketFiled === 'N/A') { // If not explicitly set or set to N/A, it's 'Required'
          dhlTicketFiled = 'Required';
        }
        // If dhlTicketFiled is 'Filed', keep its value, user would have set dhlClearDate
      } else { // If DHL instructions are 'no' or 'na', then ticket field is 'N/A'
        dhlTicketFiled = 'N/A';
        dhlClearDate = ''; // Clear clear date if DHL is not applicable
      }
      
      const jobData = {
        ...formData,
        scheduled: scheduledValue,
        foreman_assigned: foremanValue,
        neighbor_access_received: neighborAccessReceived,
        dhl_ticket_filed: dhlTicketFiled,
        dhl_clear_date: dhlClearDate,
      };

      if (editingJob) {
        await Job.update(editingJob.id, jobData);
      } else {
        await Job.create(jobData);
      }

      setShowForm(false);
      setEditingJob(null);
      setFormData({
        name: "",
        description: "",
        job_type: "",
        status: "won_not_ready",
        start_date: "",
        end_date: "",
        client: "",
        location: "",
        work_order_link: "",
        assigned_sales_rep_id: "none",
        assigned_crew_id: "none",
        assigned_equipment_ids: [],
        assigned_employee_ids: [],
        estimated_inventory_items: [],
        is_archived: false,
        hours_proposed: 0,
        hours_tracked: 0,
        date_client_expecting: "",
        scheduled: "no",
        foreman_assigned: "no",
        porta_potty_delivery_date: "",
        porta_potty_pickup_date: "",
        plant_delivery_date: "",
        material_delivery_date: "",
        crew_schedule_delay: "",
        email_signed_agreement: "",
        email_signed_agreement_note: "",
        lmn_type_client: "",
        lmn_type_client_note: "",
        round_up_application: "",
        round_up_application_note: "",
        subcontractor_prep: "",
        subcontractor_prep_note: "",
        paver_pattern_sheet: "",
        paver_pattern_sheet_note: "",
        neighbor_access_requested: "",
        neighbor_access_requested_note: "",
        neighbor_access_received: "",
        neighbor_access_received_note: "",
        dhl_instructions: "",
        dhl_instructions_note: "",
        dhl_ticket_filed: "",
        dhl_clear_date: "",
        septic_layout: "",
        septic_layout_note: "",
        job_planner: "",
        job_planner_note: "",
        purchase_orders_sent: "",
        purchase_orders_sent_note: "",
        job_in_lmn_crew_app: "",
        job_in_lmn_crew_app_note: "",
        plan_printed: "",
        plan_printed_note: "",
        site_photos: "",
        site_photos_note: "",
        work_order_copy_project_planner: "",
        work_order_copy_project_planner_note: "",
        lmn_status_sold_in_production: "",
        lmn_status_sold_in_production_note: "",
        subcontractor_coordinated: "",
        subcontractor_coordinated_note: "",
        plant_delivery_scheduled: "",
        plant_delivery_scheduled_note: "",
        plants_ready: "",
        plants_ready_note: "",
        material_delivery_scheduled: "",
        material_delivery_scheduled_note: "",
        porta_potty_ordered: "",
        porta_potty_ordered_note: "",
        project_completion_email_sent: "",
        project_completion_email_sent_note: "",
        thank_referral_source: "",
        thank_referral_source_note: "",
        thank_you_gift: "",
        thank_you_gift_note: "",
        lmn_prepare_invoice: "",
        lmn_prepare_invoice_note: "",
        foreman_feedback_completed: "",
        foreman_feedback_completed_note: "",
        work_orders_archived: "",
        work_orders_archived_note: ""
      });
      setFormActiveTab("basic");
      await loadData();
    } catch (error) {
      console.error("Error saving job:", error);
      alert("Failed to save job. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const getSalesPrepColor = () => {
    if (!formData) return 'gray';
    return getSalesPrepCompletion(formData);
  };

  const getProductionColor = () => {
    if (!formData) return 'gray';
    return getProductionCompletion(formData);
  };

  const getCloseOutColor = () => {
    if (!formData) return 'gray';
    return getCloseOutCompletion(formData);
  };

  const handleEdit = (job) => {
    if (!canEdit) {
      alert("Only administrators can edit jobs.");
      return;
    }
    setEditingJob(job);
    setFormData({
      ...job,
      assigned_crew_id: job.assigned_crew_id || "none",
      assigned_sales_rep_id: job.assigned_sales_rep_id || "none",
      assigned_equipment_ids: job.assigned_equipment_ids || [],
      assigned_employee_ids: job.assigned_employee_ids || [],
      estimated_inventory_items: job.estimated_inventory_items || [],
      crew_schedule_delay: job.crew_schedule_delay || "",
      email_signed_agreement: job.email_signed_agreement || "",
      email_signed_agreement_note: job.email_signed_agreement_note || "",
      lmn_type_client: job.lmn_type_client || "",
      lmn_type_client_note: job.lmn_type_client_note || "",
      round_up_application: job.round_up_application || "",
      round_up_application_note: job.round_up_application_note || "",
      subcontractor_prep: job.subcontractor_prep || "",
      subcontractor_prep_note: job.subcontractor_prep_note || "",
      paver_pattern_sheet: job.paver_pattern_sheet || "",
      paver_pattern_sheet_note: job.paver_pattern_sheet_note || "",
      neighbor_access_requested: job.neighbor_access_requested || "",
      neighbor_access_requested_note: job.neighbor_access_requested_note || "",
      neighbor_access_received: job.neighbor_access_received || "",
      neighbor_access_received_note: job.neighbor_access_received_note || "",
      dhl_instructions: job.dhl_instructions || "",
      dhl_instructions_note: job.dhl_instructions_note || "",
      dhl_ticket_filed: job.dhl_ticket_filed || "",
      dhl_clear_date: job.dhl_clear_date || "",
      septic_layout: job.septic_layout || "",
      septic_layout_note: job.septic_layout_note || "",
      job_planner: job.job_planner || "",
      job_planner_note: job.job_planner_note || "",
      purchase_orders_sent: job.purchase_orders_sent || "",
      purchase_orders_sent_note: job.purchase_orders_sent_note || "",
      job_in_lmn_crew_app: job.job_in_lmn_crew_app || "",
      job_in_lmn_crew_app_note: job.job_in_lmn_crew_app_note || "",
      plan_printed: job.plan_printed || "",
      plan_printed_note: job.plan_printed_note || "",
      site_photos: job.site_photos || "",
      site_photos_note: job.site_photos_note || "",
      work_order_copy_project_planner: job.work_order_copy_project_planner || "",
      work_order_copy_project_planner_note: job.work_order_copy_project_planner_note || "",
      lmn_status_sold_in_production: job.lmn_status_sold_in_production || "",
      lmn_status_sold_in_production_note: job.lmn_status_sold_in_production_note || "",
      subcontractor_coordinated: job.subcontractor_coordinated || "",
      subcontractor_coordinated_note: job.subcontractor_coordinated_note || "",
      plant_delivery_scheduled: job.plant_delivery_scheduled || "",
      plant_delivery_scheduled_note: job.plant_delivery_scheduled_note || "",
      plants_ready: job.plants_ready || "",
      plants_ready_note: job.plants_ready_note || "",
      material_delivery_scheduled: job.material_delivery_scheduled || "",
      material_delivery_scheduled_note: job.material_delivery_scheduled_note || "",
      porta_potty_ordered: job.porta_potty_ordered || "",
      porta_potty_ordered_note: job.porta_potty_ordered_note || "",
      project_completion_email_sent: job.project_completion_email_sent || "",
      project_completion_email_sent_note: job.project_completion_email_sent_note || "",
      thank_referral_source: job.thank_referral_source || "",
      thank_referral_source_note: job.thank_referral_source_note || "",
      thank_you_gift: job.thank_you_gift || "",
      thank_you_gift_note: job.thank_you_gift_note || "",
      lmn_prepare_invoice: job.lmn_prepare_invoice || "",
      lmn_prepare_invoice_note: job.lmn_prepare_invoice_note || "",
      foreman_feedback_completed: job.foreman_feedback_completed || "",
      foreman_feedback_completed_note: job.foreman_feedback_completed_note || "",
      work_orders_archived: job.work_orders_archived || "",
      work_orders_archived_note: job.work_orders_archived_note || ""
    });
    setFormActiveTab("basic");
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!canEdit) {
      alert("Only administrators can delete jobs.");
      return;
    }

    if (confirm("Are you sure you want to delete this job?")) {
      await Job.delete(id);
      await loadData();
    }
  };

  const toggleEquipmentSelection = (equipmentId) => {
    setFormData((prev) => {
      const current = prev.assigned_equipment_ids || [];
      if (current.includes(equipmentId)) {
        return { ...prev, assigned_equipment_ids: current.filter((id) => id !== equipmentId) };
      } else {
        return { ...prev, assigned_equipment_ids: [...current, equipmentId] };
      }
    });
  };

  const toggleEmployeeSelection = (userId) => {
    setFormData((prev) => {
      const current = prev.assigned_employee_ids || [];
      if (current.includes(userId)) {
        return { ...prev, assigned_employee_ids: current.filter((id) => id !== userId) };
      } else {
        return { ...prev, assigned_employee_ids: [...current, userId] };
      }
    });
  };

  const addEstimatedItem = () => {
    if (!selectedInventoryItem || estimatedQuantity <= 0) return;

    const item = inventoryItems.find((i) => i.id === selectedInventoryItem);
    if (!item) return;

    const newItem = {
      item_id: item.id,
      item_name: item.name,
      item_sku: item.sku || "",
      quantity: estimatedQuantity,
      unit: item.unit,
      cost_per_unit: item.cost_per_unit || 0
    };

    setFormData((prev) => ({
      ...prev,
      estimated_inventory_items: [...(prev.estimated_inventory_items || []), newItem]
    }));

    setSelectedInventoryItem("");
    setEstimatedQuantity(0);
  };

  const removeEstimatedItem = (index) => {
    setFormData((prev) => ({
      ...prev,
      estimated_inventory_items: prev.estimated_inventory_items.filter((_, i) => i !== index)
    }));
  };

  const openNoteDialog = (fieldName, currentNote) => {
    if (!canEdit) return;
    setEditingNoteField(fieldName);
    setTempNote(currentNote || "");
  };

  const saveNote = () => {
    if (editingNoteField) {
      setFormData((prev) => ({
        ...prev,
        [editingNoteField]: tempNote
      }));
      setEditingNoteField(null);
      setTempNote("");
    }
  };

  const renderYesNoNAField = (fieldName, label) => {
    const noteFieldName = `${fieldName}_note`;
    return (
      <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
        <div className="flex-1">
          <label className="text-sm font-medium text-gray-700">{label}</label>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant={formData[fieldName] === "yes" ? "default" : "outline"}
            size="sm"
            onClick={() => setFormData({ ...formData, [fieldName]: "yes" })}
            className={formData[fieldName] === "yes" ? "bg-green-600 hover:bg-green-700" : ""}
            disabled={!canEdit}
          >
            Yes
          </Button>
          <Button
            type="button"
            variant={formData[fieldName] === "no" ? "default" : "outline"}
            size="sm"
            onClick={() => setFormData({ ...formData, [fieldName]: "no" })}
            className={formData[fieldName] === "no" ? "bg-red-600 hover:bg-red-700" : ""}
            disabled={!canEdit}
          >
            No
          </Button>
          <Button
            type="button"
            variant={formData[fieldName] === "na" ? "default" : "outline"}
            size="sm"
            onClick={() => setFormData({ ...formData, [fieldName]: "na" })}
            className={formData[fieldName] === "na" ? "bg-gray-600 hover:bg-gray-700" : ""}
            disabled={!canEdit}
          >
            N/A
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => openNoteDialog(noteFieldName, formData[noteFieldName])}
            disabled={!canEdit}
          >
            <MessageSquare className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  };

  const renderDHLField = () => {
    // Only show DHL fields if DHL instructions were 'yes' in sales prep
    if (formData.dhl_instructions !== 'yes') {
      return null;
    }

    return (
      <div className="space-y-3">
        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
          <div className="flex-1">
            <label className="text-sm font-medium text-gray-700">DHL Ticket Filed</label>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant={formData.dhl_ticket_filed === "Filed" ? "default" : "outline"}
              size="sm"
              onClick={() => setFormData({ ...formData, dhl_ticket_filed: "Filed" })}
              className={formData.dhl_ticket_filed === "Filed" ? "bg-green-600 hover:bg-green-700" : ""}
              disabled={!canEdit}
            >
              Filed
            </Button>
            <Button
              type="button"
              variant={formData.dhl_ticket_filed === "Required" ? "default" : "outline"}
              size="sm"
              onClick={() => setFormData({ ...formData, dhl_ticket_filed: "Required" })}
              className={formData.dhl_ticket_filed === "Required" ? "bg-amber-600 hover:bg-amber-700" : ""}
              disabled={!canEdit}
            >
              Required
            </Button>
            <Button
              type="button"
              variant={formData.dhl_ticket_filed === "N/A" ? "default" : "outline"}
              size="sm"
              onClick={() => setFormData({ ...formData, dhl_ticket_filed: "N/A" })}
              className={formData.dhl_ticket_filed === "N/A" ? "bg-gray-600 hover:bg-gray-700" : ""}
              disabled={!canEdit}
            >
              N/A
            </Button>
          </div>
        </div>
        {formData.dhl_ticket_filed === "Filed" && (
          <div className="ml-3 space-y-2">
            <label className="text-sm font-medium text-gray-700">Clear Date *</label>
            <Input
              type="date"
              value={formData.dhl_clear_date || ""}
              onChange={(e) => setFormData({ ...formData, dhl_clear_date: e.target.value })}
              className="border-gray-300"
              disabled={!canEdit}
            />
          </div>
        )}
      </div>
    );
  };

  const getCrewName = (crewId) => {
    const crew = crews.find((c) => c.id === crewId);
    return crew?.name || "No Crew";
  };

  const getSalesRepName = (salesRepId) => {
    if (!salesRepId || salesRepId === "none") return null;
    const user = users.find(u => u.id === salesRepId);
    return user?.display_name || user?.full_name || null;
  };

  const getForemanName = (employeeIds) => {
    if (!employeeIds || employeeIds.length === 0) return null;

    const foreman = users.find(u =>
      employeeIds.includes(u.id) && 
      u.position?.toLowerCase().includes('foreman')
    );

    return foreman?.display_name || foreman?.full_name || null;
  };

  const getEquipmentNames = (equipmentIds) => {
    if (!equipmentIds || equipmentIds.length === 0) return "No Equipment Assigned";
    return equipmentIds.map((eqId) => {
      const eq = equipment.find((e) => e.id === eqId);
      return eq?.name || "Unknown";
    }).join(", ");
  };

  const getEmployeeNames = (employeeIds) => {
    if (!employeeIds || employeeIds.length === 0) return "No Employees Assigned";
    
    const names = employeeIds
      .map(empId => {
        const user = users.find(u => u.id === empId);
        return user?.display_name || user?.full_name || null;
      })
      .filter(name => name !== null);
    
    return names.length > 0 ? names.join(", ") : "No Employees Assigned";
  };

  const isJobInProgress = (job) => {
    if (!job.start_date || !job.end_date) return false;
    const now = new Date();
    const startDate = parseISO(job.start_date);
    const endDate = parseISO(job.end_date);

    return isWithinInterval(now, { start: startOfDay(startDate), end: endOfDay(endDate) });
  };

  const getDisplayStatusBadge = (job) => {
    if (job._calculatedStatus === 'close_out') {
      return { text: 'Close Out', color: 'bg-amber-100 text-amber-800 border-amber-200' };
    }

    if (job._calculatedStatus === 'active') {
      return { text: 'Active', color: 'bg-green-100 text-green-800 border-green-200' };
    }

    if (job._calculatedStatus === 'in_production') {
      return { text: 'In Production', color: 'bg-blue-100 text-blue-800 border-blue-200' };
    }

    if (job._calculatedStatus === 'won_not_ready') {
      return { text: 'Won Not Ready', color: 'bg-gray-100 text-gray-800 border-gray-200' };
    }

    if (job._calculatedStatus === 'completed') {
      return { text: 'Completed', color: 'bg-purple-100 text-purple-800 border-purple-200' };
    }

    return { text: 'Active', color: 'bg-green-100 text-green-800 border-green-200' };
  };

  const checkInsufficientStock = (job) => {
    if (!job.estimated_inventory_items || job.estimated_inventory_items.length === 0) {
      return false;
    }

    return job.estimated_inventory_items.some((estimatedItem) => {
      const inventoryItem = inventoryItems.find((item) => item.id === estimatedItem.item_id);
      return !inventoryItem || inventoryItem.quantity < estimatedItem.quantity;
    });
  };

  const canSeeSalesPrep = accessLevel === 'admin' || accessLevel === 'manager';

  // Determine which tabs to show based on role and view
  const getVisibleTabs = () => {
    if (accessLevel === 'user') {
      return ['active'];
    }

    if (accessLevel === 'manager' && isPhoneView) {
      return ['in_production', 'active', 'close_out', 'completed'];
    }

    // Admin or manager on larger screens see all tabs
    return ['won_not_ready', 'in_production', 'active', 'close_out', 'completed'];
  };

  const visibleTabs = getVisibleTabs();

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-green-700 mb-2 font-bold text-3xl md:text-4xl">Jobs Management</h1>
            <p className="text-gray-600">Manage landscape projects and enhancements</p>
          </div>
          {canEdit && (
            <Button
              onClick={() => {
                setEditingJob(null);
                setFormData({
                  name: "",
                  description: "",
                  job_type: "",
                  status: "won_not_ready",
                  start_date: "",
                  end_date: "",
                  client: "",
                  location: "",
                  work_order_link: "",
                  assigned_sales_rep_id: "none",
                  assigned_crew_id: "none",
                  assigned_equipment_ids: [],
                  assigned_employee_ids: [],
                  estimated_inventory_items: [],
                  is_archived: false,
                  hours_proposed: 0,
                  hours_tracked: 0,
                  date_client_expecting: "",
                  scheduled: "no",
                  foreman_assigned: "no",
                  porta_potty_delivery_date: "",
                  porta_potty_pickup_date: "",
                  plant_delivery_date: "",
                  material_delivery_date: "",
                  crew_schedule_delay: "",
                  email_signed_agreement: "",
                  email_signed_agreement_note: "",
                  lmn_type_client: "",
                  lmn_type_client_note: "",
                  round_up_application: "",
                  round_up_application_note: "",
                  subcontractor_prep: "",
                  subcontractor_prep_note: "",
                  paver_pattern_sheet: "",
                  paver_pattern_sheet_note: "",
                  neighbor_access_requested: "",
                  neighbor_access_requested_note: "",
                  neighbor_access_received: "",
                  neighbor_access_received_note: "",
                  dhl_instructions: "",
                  dhl_instructions_note: "",
                  dhl_ticket_filed: "",
                  dhl_clear_date: "",
                  septic_layout: "",
                  septic_layout_note: "",
                  job_planner: "",
                  job_planner_note: "",
                  purchase_orders_sent: "",
                  purchase_orders_sent_note: "",
                  job_in_lmn_crew_app: "",
                  job_in_lmn_crew_app_note: "",
                  plan_printed: "",
                  plan_printed_note: "",
                  site_photos: "",
                  site_photos_note: "",
                  work_order_copy_project_planner: "",
                  work_order_copy_project_planner_note: "",
                  lmn_status_sold_in_production: "",
                  lmn_status_sold_in_production_note: "",
                  subcontractor_coordinated: "",
                  subcontractor_coordinated_note: "",
                  plant_delivery_scheduled: "",
                  plant_delivery_scheduled_note: "",
                  plants_ready: "",
                  plants_ready_note: "",
                  material_delivery_scheduled: "",
                  material_delivery_scheduled_note: "",
                  porta_potty_ordered: "",
                  porta_potty_ordered_note: "",
                  project_completion_email_sent: "",
                  project_completion_email_sent_note: "",
                  thank_referral_source: "",
                  thank_referral_source_note: "",
                  thank_you_gift: "",
                  thank_you_gift_note: "",
                  lmn_prepare_invoice: "",
                  lmn_prepare_invoice_note: "",
                  foreman_feedback_completed: "",
                  foreman_feedback_completed_note: "",
                  work_orders_archived: "",
                  work_orders_archived_note: ""
                });
                setFormActiveTab("basic");
                setShowForm(!showForm);
              }}
              className="bg-amber-500 hover:bg-amber-600 text-white shadow-md"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Job
            </Button>
          )}
        </div>

        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-8"
            >
              <Card className="border-none shadow-xl">
                <form onSubmit={handleSubmit}>
                  <div className="p-6">
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="text-2xl font-bold text-gray-900">
                        {editingJob ? 'Edit Job' : 'New Job'}
                      </h2>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                          setShowForm(false);
                          setEditingJob(null);
                        }}
                      >
                        <X className="w-5 h-5" />
                      </Button>
                    </div>

                    <Tabs value={formActiveTab} onValueChange={setFormActiveTab}>
                      <TabsList className="grid w-full grid-cols-5 mb-6">
                        <TabsTrigger value="basic">Basic Info</TabsTrigger>
                        {canSeeSalesPrep && (
                          <TabsTrigger value="sales_prep" className="relative">
                            Sales Prep
                            <span className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${
                              getSalesPrepColor() === 'green' ? 'bg-green-500' :
                              getSalesPrepColor() === 'orange' ? 'bg-orange-500' :
                              'bg-red-500'
                            }`} />
                          </TabsTrigger>
                        )}
                        <TabsTrigger value="production" className="relative">
                          Production
                          <span className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${
                            getProductionColor() === 'green' ? 'bg-green-500' :
                            getProductionColor() === 'orange' ? 'bg-orange-500' :
                            'bg-red-500'
                          }`} />
                        </TabsTrigger>
                        <TabsTrigger value="materials">Estimated Shop Materials</TabsTrigger>
                        <TabsTrigger value="close_out" className="relative">
                          Close Out
                          <span className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${
                            getCloseOutColor() === 'green' ? 'bg-green-500' :
                            getCloseOutColor() === 'orange' ? 'bg-orange-500' :
                            'bg-red-500'
                          }`} />
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="basic" className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm font-medium text-gray-700 mb-2 block">Job Name *</label>
                            <Input
                              value={formData.name}
                              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                              placeholder="e.g., Smith Residence Landscaping"
                              required
                              disabled={!canEdit}
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium text-gray-700 mb-2 block">Job Type</label>
                            <Select
                              value={formData.job_type}
                              onValueChange={(value) => setFormData({ ...formData, job_type: value })}
                              disabled={!canEdit}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select job type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Softscape">Softscape</SelectItem>
                                <SelectItem value="Hardscape">Hardscape</SelectItem>
                                <SelectItem value="Enhancement">Enhancement</SelectItem>
                                <SelectItem value="Warranty">Warranty</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div>
                          <label className="text-sm font-medium text-gray-700 mb-2 block">Client</label>
                          <Input
                            value={formData.client}
                            onChange={(e) => setFormData({ ...formData, client: e.target.value })}
                            placeholder="Client name"
                            disabled={!canEdit}
                          />
                        </div>

                        <div>
                          <label className="text-sm font-medium text-gray-700 mb-2 block">Location</label>
                          <Input
                            value={formData.location}
                            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                            placeholder="Job site address"
                            disabled={!canEdit}
                          />
                        </div>

                        <div>
                          <label className="text-sm font-medium text-gray-700 mb-2 block">Description</label>
                          <Textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Job description..."
                            className="h-24"
                            disabled={!canEdit}
                          />
                        </div>

                        <div>
                          <label className="text-sm font-medium text-gray-700 mb-2 block">Work Order Link</label>
                          <Input
                            value={formData.work_order_link}
                            onChange={(e) => setFormData({ ...formData, work_order_link: e.target.value })}
                            placeholder="https://..."
                            disabled={!canEdit}
                          />
                        </div>

                        <div>
                          <label className="text-sm font-medium text-gray-700 mb-2 block">Sales Representative</label>
                          <Select
                            value={formData.assigned_sales_rep_id}
                            onValueChange={(value) => setFormData({ ...formData, assigned_sales_rep_id: value })}
                            disabled={!canEdit}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select sales rep" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">No Sales Rep</SelectItem>
                              {users.filter((u) => u.position?.toLowerCase().includes('sales')).map((user) => (
                                <SelectItem key={user.id} value={user.id}>
                                  {user.display_name || user.full_name || user.email}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </TabsContent>

                      {canSeeSalesPrep && (
                        <TabsContent value="sales_prep" className="space-y-3">
                          {renderYesNoNAField("email_signed_agreement", "Email signed agreement to accounting")}
                          {renderYesNoNAField("lmn_type_client", "LMN type = Client")}
                          {renderYesNoNAField("round_up_application", "Round Up Application Needed")}
                          {renderYesNoNAField("subcontractor_prep", "Subcontractor Prep")}
                          {renderYesNoNAField("paver_pattern_sheet", "Paver Pattern Sheet")}
                          {renderYesNoNAField("neighbor_access_requested", "Neighbor Access Requested")}
                          {renderYesNoNAField("dhl_instructions", "DHL Instructions")}
                          {renderYesNoNAField("septic_layout", "Septic Layout")}
                          {renderYesNoNAField("job_planner", "Work Order - LMN Job Planner")}
                          {renderYesNoNAField("purchase_orders_sent", "Purchase Orders Sent and Printed")}
                          {renderYesNoNAField("job_in_lmn_crew_app", "Job in LMN Crew App")}
                          {renderYesNoNAField("plan_printed", "Work Order - Plan Printed")}
                          {renderYesNoNAField("site_photos", "Work Order - Site Photos")}
                          {renderYesNoNAField("work_order_copy_project_planner", "Work Order - Copy Project Planner")}
                          {renderYesNoNAField("lmn_status_sold_in_production", "LMN Status - Sold | In Production")}
                        </TabsContent>
                      )}

                      <TabsContent value="production" className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm font-medium text-gray-700 mb-2 block">Start Date</label>
                            <Input
                              type="date"
                              value={formData.start_date}
                              onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                              disabled={!canEdit}
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium text-gray-700 mb-2 block">End Date</label>
                            <Input
                              type="date"
                              value={formData.end_date}
                              onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                              disabled={!canEdit}
                            />
                          </div>
                        </div>

                        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                          <p className="text-sm text-blue-900 font-medium mb-1">
                            Scheduled: {checkScheduled(formData.start_date, formData.end_date)}
                          </p>
                          <p className="text-sm text-blue-900 font-medium">
                            Foreman Assigned: {checkForeman(formData.assigned_employee_ids)}
                          </p>
                        </div>

                        <div>
                          <label className="text-sm font-medium text-gray-700 mb-2 block">Assigned Crew</label>
                          <Select
                            value={formData.assigned_crew_id}
                            onValueChange={(value) => setFormData({ ...formData, assigned_crew_id: value })}
                            disabled={!canEdit}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select crew" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">No Crew</SelectItem>
                              {crews.map((crew) => (
                                <SelectItem key={crew.id} value={crew.id}>{crew.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <label className="text-sm font-medium text-gray-700 mb-3 block">Assigned Equipment</label>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-48 overflow-y-auto p-4 bg-gray-50 rounded-lg border">
                            {equipment.length === 0 ? (
                              <p className="text-sm text-gray-500 col-span-full">No equipment available</p>
                            ) : (
                              equipment.map((eq) => (
                                <div key={eq.id} className="flex items-center space-x-2">
                                  <Checkbox
                                    id={`eq-${eq.id}`}
                                    checked={(formData.assigned_equipment_ids || []).includes(eq.id)}
                                    onCheckedChange={() => toggleEquipmentSelection(eq.id)}
                                    disabled={!canEdit}
                                  />
                                  <label htmlFor={`eq-${eq.id}`} className="text-sm cursor-pointer">
                                    {eq.name}
                                  </label>
                                </div>
                              ))
                            )}
                          </div>
                        </div>

                        <div>
                          <label className="text-sm font-medium text-gray-700 mb-3 block">Assigned Employees (Landscape Division Only)</label>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-48 overflow-y-auto p-4 bg-gray-50 rounded-lg border">
                            {getAssignableEmployees().length === 0 ? (
                              <p className="text-sm text-gray-500 col-span-full">No assignable employees available</p>
                            ) : (
                              getAssignableEmployees().map((user) => (
                                <div key={user.id} className="flex items-center space-x-2">
                                  <Checkbox
                                    id={`user-${user.id}`}
                                    checked={(formData.assigned_employee_ids || []).includes(user.id)}
                                    onCheckedChange={() => toggleEmployeeSelection(user.id)}
                                    disabled={!canEdit}
                                  />
                                  <label htmlFor={`user-${user.id}`} className="text-sm cursor-pointer">
                                    {user.display_name || user.full_name || user.email}
                                  </label>
                                </div>
                              ))
                            )}
                          </div>
                        </div>

                        {renderYesNoNAField("subcontractor_coordinated", "Subcontractor Coordinated")}
                        
                        {renderYesNoNAField("plant_delivery_scheduled", "Plant Delivery Scheduled")}
                        {formData.plant_delivery_scheduled === "yes" && (
                          <div className="ml-6 space-y-2">
                            <label className="text-sm font-medium text-gray-700">Plant Delivery Date</label>
                            <Input
                              type="date"
                              value={formData.plant_delivery_date || ""}
                              onChange={(e) => setFormData({ ...formData, plant_delivery_date: e.target.value })}
                              disabled={!canEdit}
                            />
                          </div>
                        )}

                        {renderYesNoNAField("plants_ready", "Plants Ready")}
                        
                        {renderYesNoNAField("material_delivery_scheduled", "Material Delivery Scheduled")}
                        {formData.material_delivery_scheduled === "yes" && (
                          <div className="ml-6 space-y-2">
                            <label className="text-sm font-medium text-gray-700">Material Delivery Date</label>
                            <Input
                              type="date"
                              value={formData.material_delivery_date || ""}
                              onChange={(e) => setFormData({ ...formData, material_delivery_date: e.target.value })}
                              disabled={!canEdit}
                            />
                          </div>
                        )}

                        {renderYesNoNAField("porta_potty_ordered", "Porta Potty Ordered")}
                        {formData.porta_potty_ordered === "yes" && (
                          <div className="ml-6 space-y-4">
                            <div className="space-y-2">
                              <label className="text-sm font-medium text-gray-700">Porta Potty Delivery Date</label>
                              <Input
                                type="date"
                                value={formData.porta_potty_delivery_date || ""}
                                onChange={(e) => setFormData({ ...formData, porta_potty_delivery_date: e.target.value })}
                                disabled={!canEdit}
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-medium text-gray-700">Porta Potty Pickup Date</label>
                              <Input
                                type="date"
                                value={formData.porta_potty_pickup_date || ""}
                                onChange={(e) => setFormData({ ...formData, porta_potty_pickup_date: e.target.value })}
                                disabled={!canEdit}
                              />
                            </div>
                          </div>
                        )}

                        {renderDHLField()}

                        {formData.neighbor_access_requested === "yes" && renderYesNoNAField("neighbor_access_received", "Neighbor Access Received")}
                      </TabsContent>

                      <TabsContent value="materials" className="space-y-4">
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                          <p className="text-sm text-blue-800">
                            Add estimated inventory items needed for this job. This helps track material requirements and detect low stock issues.
                          </p>
                        </div>

                        <div className="grid md:grid-cols-3 gap-4">
                          <div className="md:col-span-2">
                            <label className="text-sm font-medium text-gray-700 mb-2 block">Select Item</label>
                            <Select
                              value={selectedInventoryItem}
                              onValueChange={setSelectedInventoryItem}
                              disabled={!canEdit}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Choose inventory item" />
                              </SelectTrigger>
                              <SelectContent>
                                {inventoryItems.map((item) =>
                                  <SelectItem key={item.id} value={item.id}>
                                    {item.name} - {item.quantity} {item.unit} available
                                  </SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <label className="text-sm font-medium text-gray-700 mb-2 block">Quantity</label>
                            <div className="flex gap-2">
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                value={estimatedQuantity}
                                onChange={(e) => setEstimatedQuantity(parseFloat(e.target.value) || 0)}
                                placeholder="0"
                                disabled={!canEdit}
                              />

                              <Button
                                type="button"
                                onClick={addEstimatedItem}
                                disabled={!selectedInventoryItem || estimatedQuantity <= 0 || !canEdit}
                              >
                                <Plus className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {(formData.estimated_inventory_items || []).map((item, index) =>
                            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                              <div>
                                <p className="font-semibold text-gray-900">{item.item_name}</p>
                                <p className="text-sm text-gray-600">
                                  {item.quantity} {item.unit} {canSeeCosts && `× $${item.cost_per_unit.toFixed(2)} = $${(item.quantity * item.cost_per_unit).toFixed(2)}`}
                                </p>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeEstimatedItem(index)}
                                className="text-red-600 hover:text-red-700"
                                disabled={!canEdit}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          )}
                          {(formData.estimated_inventory_items || []).length === 0 &&
                            <p className="text-center text-gray-500 py-8">No estimated items added yet</p>
                          }
                        </div>
                      </TabsContent>

                      <TabsContent value="close_out" className="space-y-3">
                        {renderYesNoNAField("project_completion_email_sent", "Project completion email sent to client")}
                        {renderYesNoNAField("thank_referral_source", "Thank referral source")}
                        {renderYesNoNAField("thank_you_gift", "Thank you gift provided")}
                        {renderYesNoNAField("lmn_prepare_invoice", "LMN Status = Prepare Invoice and Archive")}
                        {renderYesNoNAField("foreman_feedback_completed", "Foreman feedback completed")}
                        {renderYesNoNAField("work_orders_archived", "Work orders archived")}
                      </TabsContent>
                    </Tabs>
                  </div>

                  <div className="border-t p-6 flex justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowForm(false);
                        setEditingJob(null);
                      }}
                    >
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSaving || !canEdit}
                      className="bg-amber-500 hover:bg-amber-600 text-white"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {isSaving ? 'Saving...' : 'Save Job'}
                    </Button>
                  </div>
                </form>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {editingNoteField &&
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md">
              <div className="p-6">
                <h3 className="text-lg font-bold mb-4">Add Note</h3>
                <Textarea
                  value={tempNote}
                  onChange={(e) => setTempNote(e.target.value)}
                  placeholder="Enter note..."
                  className="h-32 mb-4"
                  disabled={!canEdit}
                />

                <div className="flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditingNoteField(null);
                      setTempNote("");
                    }}
                  >
                    Cancel
                  </Button>
                  <Button onClick={saveNote} disabled={!canEdit}>
                    Save Note
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        }

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-8">
          <TabsList className={`grid w-full ${visibleTabs.length === 1 ? 'grid-cols-1' : visibleTabs.length === 4 ? 'grid-cols-4' : 'grid-cols-5'}`}>
            {visibleTabs.includes('won_not_ready') && <TabsTrigger value="won_not_ready">Won Not Ready</TabsTrigger>}
            {visibleTabs.includes('in_production') && <TabsTrigger value="in_production">In Production</TabsTrigger>}
            {visibleTabs.includes('active') && <TabsTrigger value="active">Active Jobs</TabsTrigger>}
            {visibleTabs.includes('close_out') && <TabsTrigger value="close_out">Close Out</TabsTrigger>}
            {visibleTabs.includes('completed') && <TabsTrigger value="completed">Completed</TabsTrigger>}
          </TabsList>

          <div className="bg-white rounded-xl shadow-md p-6 mt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  placeholder="Search by name, client, or location..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 border-gray-300"
                />
              </div>
            </div>
          </div>

          {["won_not_ready", "in_production", "active", "close_out", "completed"].map((tabValue) =>
            visibleTabs.includes(tabValue) && (
              <TabsContent key={tabValue} value={tabValue} className="mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <AnimatePresence>
                    {filteredJobs.map((job) => {
                      const displayStatus = getDisplayStatusBadge(job);
                      const hasInsufficientStock = checkInsufficientStock(job);
                      const inProgress = isJobInProgress(job);

                      return (
                        <motion.div
                          key={job.id}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                        >
                          <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300">
                            <CardContent className="p-6">
                              <div className="flex items-start justify-between mb-3">
                                <div className="p-3 bg-green-100 rounded-xl">
                                  <Briefcase className="w-6 h-6 text-green-600" />
                                </div>
                                {canEdit && (
                                  <div className="flex gap-2">
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => handleEdit(job)}
                                      className="text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </Button>
                                  </div>
                                )}
                              </div>

                              <div className="mb-4">
                                <h3 className="font-bold text-lg text-gray-900 mb-3">{job.name}</h3>
                                <div className="flex flex-wrap gap-2">
                                  <Badge className={`${displayStatus.color} border`}>
                                    {displayStatus.text}
                                  </Badge>
                                  {inProgress && (
                                    <Badge className="bg-blue-100 text-blue-800 border-blue-200">
                                      In Progress
                                    </Badge>
                                  )}
                                  {job.job_type && (
                                    <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-200">
                                      {job.job_type}
                                    </Badge>
                                  )}
                                  {hasInsufficientStock && (
                                    <Badge className="bg-red-100 text-red-800 border-red-200">
                                      Low Stock
                                    </Badge>
                                  )}
                                </div>
                              </div>

                              {job.description && (
                                <p className="text-gray-600 text-sm mb-4 line-clamp-2">{job.description}</p>
                              )}

                              <div className="space-y-2 mb-4">
                                {job.client && (
                                  <div className="flex items-center gap-2 text-sm text-gray-700">
                                    <UserIcon className="w-4 h-4 text-gray-400" />
                                    <span>{job.client}</span>
                                  </div>
                                )}
                                {job.location && (
                                  <div className="flex items-center gap-2 text-sm text-gray-700">
                                    <MapPin className="w-4 h-4 text-gray-400" />
                                    <a
                                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.location)}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-blue-600 hover:underline truncate"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      {job.location}
                                    </a>
                                  </div>
                                )}
                                {job.start_date && (
                                  <div className="flex items-center gap-2 text-sm text-gray-700">
                                    <Calendar className="w-4 h-4 text-gray-400" />
                                    <span>
                                      {format(parseISO(job.start_date), 'MMM d, yyyy')}
                                      {job.end_date && ` - ${format(parseISO(job.end_date), 'MMM d, yyyy')}`}
                                    </span>
                                  </div>
                                )}
                                {job.assigned_sales_rep_id && getSalesRepName(job.assigned_sales_rep_id) && (
                                  <div className="flex items-center gap-2 text-sm text-gray-700">
                                    <UserIcon className="w-4 h-4 text-purple-400" />
                                    <span className="font-medium text-purple-700">Sales: {getSalesRepName(job.assigned_sales_rep_id)}</span>
                                  </div>
                                )}
                                {getForemanName(job.assigned_employee_ids) && (
                                  <div className="flex items-center gap-2 text-sm text-gray-700">
                                    <UserIcon className="w-4 h-4 text-blue-400" />
                                    <span className="font-medium text-blue-700">Foreman: {getForemanName(job.assigned_employee_ids)}</span>
                                  </div>
                                )}
                                {job.assigned_crew_id && job.assigned_crew_id !== "none" && (
                                  <div className="flex items-center gap-2 text-sm text-gray-700">
                                    <Users className="w-4 h-4 text-gray-400" />
                                    <span>Crew: {getCrewName(job.assigned_crew_id)}</span>
                                  </div>
                                )}
                                {job.work_order_link && (
                                  <div className="flex items-center gap-2 text-sm">
                                    <LinkIcon className="w-4 h-4 text-gray-400" />
                                    <a
                                      href={job.work_order_link}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-blue-600 hover:underline truncate"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      Work Order
                                    </a>
                                  </div>
                                )}
                              </div>

                              <Link to={createPageUrl("JobDetails") + "?id=" + job.id}>
                                <Button variant="outline" className="w-full border-gray-300">
                                  View Details
                                </Button>
                              </Link>
                            </CardContent>
                          </Card>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>

                {filteredJobs.length === 0 && !isLoading &&
                  <div className="text-center py-16">
                    <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Briefcase className="w-10 h-10 text-gray-400" />
                    </div>
                    <p className="text-gray-500 text-lg mb-2">No jobs found</p>
                    <p className="text-gray-400 mb-6">
                      {searchTerm ? "Try adjusting your search" : `No jobs in ${tabValue.replace('_', ' ')} status`}
                    </p>
                  </div>
                }
              </TabsContent>
            ))}
        </Tabs>
      </div>
    </div>
  );
}
