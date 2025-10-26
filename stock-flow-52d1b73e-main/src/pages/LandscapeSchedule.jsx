
import React, { useState, useEffect, useCallback } from "react";
import { Job } from "@/api/entities";
import { Crew } from "@/api/entities";
import { Equipment } from "@/api/entities";
import { User } from "@/api/entities"; // Reverted from TeamMemberProfile to User
import { ForemanDailyLog } from "@/api/entities"; // Added for daily logs
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Users, Wrench, User as UserIcon, Filter, CalendarDays, Clock } from "lucide-react";
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, subDays, format, isSameMonth, isSameDay, parseISO, isWithinInterval, addMonths, subMonths } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const statusColors = {
  active: "bg-green-500",
  completed: "bg-blue-500",
  on_hold: "bg-yellow-500",
  cancelled: "bg-red-500"
};

const getCrewColor = (crew) => {
  const colorMap = {
    blue: "bg-blue-500",
    green: "bg-green-500",
    purple: "bg-purple-500",
    orange: "bg-orange-500",
    pink: "bg-pink-500",
    indigo: "bg-indigo-500",
    red: "bg-red-500",
    yellow: "bg-yellow-500",
    teal: "bg-teal-500",
    cyan: "bg-cyan-500"
  };
  return colorMap[crew?.color || 'blue'] || 'bg-blue-500';
};

export default function LandscapeSchedule({ currentUser }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [jobs, setJobs] = useState([]);
  const [crews, setCrews] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [users, setUsers] = useState([]); // Reverted from teamMemberProfiles to users
  const [dailyLogs, setDailyLogs] = useState([]); // New state for daily logs
  const [filteredJobs, setFilteredJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [showJobDialog, setShowJobDialog] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [filterCrew, setFilterCrew] = useState("all");
  const [filterEquipment, setFilterEquipment] = useState("all");
  const [filterEmployee, setFilterEmployee] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [showDailySchedule, setShowDailySchedule] = useState(false);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [isSaving, setIsSaving] = useState(false);

  // New state for crew schedule delay
  const [showDelayDialog, setShowDelayDialog] = useState(false);
  const [delayCrewId, setDelayCrewId] = useState("");
  const [delayFromDate, setDelayFromDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [delayDays, setDelayDays] = useState(1);
  const [showDelayConfirmation, setShowDelayConfirmation] = useState(false);
  const [affectedJobsPreview, setAffectedJobsPreview] = useState([]);

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();
  const canEdit = accessLevel === 'admin';

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Small delay to space out API calls
      await new Promise(resolve => setTimeout(resolve, 50));

      // Fetch all necessary data except users first
      const [jobsData, crewsData, equipmentData, logsData] = await Promise.all([
        Job.list("start_date"), // Order by start_date
        Crew.list(),
        Equipment.list(),
        ForemanDailyLog.list('-log_date') // Fetch daily logs, ordered by log_date descending
      ]);

      setJobs(jobsData.filter(j => !j.is_archived));
      setCrews(crewsData);
      setEquipment(equipmentData);
      setDailyLogs(logsData);

      // Only try to load users if admin or manager
      // For other users, they don't need to see all users on the schedule
      if (accessLevel === 'admin' || accessLevel === 'manager') {
        try {
          const usersData = await User.list();
          setUsers(usersData);
        } catch (error) {
          console.warn("Could not load users (permission denied):", error);
          setUsers(currentUser ? [currentUser] : []);
        }
      } else {
        // For non-admin/manager users, just set current user
        setUsers(currentUser ? [currentUser] : []);
      }

    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Add slight delay to the initial data load to help prevent 429 errors
    const timer = setTimeout(() => {
      loadData();
    }, 250);

    return () => clearTimeout(timer);
  }, []);

  const filterJobs = useCallback(() => {
    let filtered = jobs;

    if (filterCrew !== "all") {
      filtered = filtered.filter(j => j.assigned_crew_id === filterCrew);
    }

    if (filterEquipment !== "all") {
      filtered = filtered.filter(j =>
        j.assigned_equipment_ids && j.assigned_equipment_ids.includes(filterEquipment)
      );
    }

    if (filterEmployee !== "all") {
      filtered = filtered.filter(j =>
        j.assigned_employee_ids && j.assigned_employee_ids.includes(filterEmployee)
      );
    }

    setFilteredJobs(filtered);
  }, [jobs, filterCrew, filterEquipment, filterEmployee]);

  useEffect(() => {
    filterJobs();
  }, [filterJobs]);

  const checkResourceConflicts = (jobData, excludeJobId) => {
    if (!jobData.start_date || !jobData.end_date) return null;

    const startDate = parseISO(jobData.start_date);
    const endDate = parseISO(jobData.end_date);

    const conflicts = {
      equipment: [],
      employees: []
    };

    const otherJobs = jobs.filter(j => j.id !== excludeJobId && !j.is_archived && j.start_date && j.end_date);

    for (const job of otherJobs) {
      const jobStart = parseISO(job.start_date);
      const jobEnd = parseISO(job.end_date);

      const overlaps = (
        isWithinInterval(startDate, { start: jobStart, end: jobEnd }) ||
        isWithinInterval(endDate, { start: jobStart, end: jobEnd }) ||
        isWithinInterval(jobStart, { start: startDate, end: endDate }) ||
        isWithinInterval(jobEnd, { start: startDate, end: endDate })
      );

      if (overlaps) {
        if (job.assigned_equipment_ids && jobData.assigned_equipment_ids) {
          const conflictingEquipment = job.assigned_equipment_ids.filter(eqId =>
            jobData.assigned_equipment_ids.includes(eqId)
          );
          conflictingEquipment.forEach(eqId => {
            const eq = equipment.find(e => e.id === eqId);
            if (eq && !conflicts.equipment.some(c => c.id === eqId)) {
              conflicts.equipment.push({ id: eqId, name: eq.name, job: job.name });
            }
          });
        }

        if (job.assigned_employee_ids && jobData.assigned_employee_ids) {
          const conflictingEmployees = job.assigned_employee_ids.filter(empId =>
            jobData.assigned_employee_ids.includes(empId)
          );
          conflictingEmployees.forEach(empId => {
            const user = users.find(u => u.id === empId); // Reverted from teamMemberProfiles.find(u => u.entity_id === empId)
            if (user && !conflicts.employees.some(c => c.id === empId)) {
              conflicts.employees.push({ id: empId, name: user.display_name || user.full_name, job: job.name }); // Reverted to user.display_name or user.full_name
            }
          });
        }
      }
    }

    if (conflicts.equipment.length > 0 || conflicts.employees.length > 0) {
      return conflicts;
    }

    return null;
  };

  const handleJobClick = (job) => {
    setSelectedJob(job);
    setEditingJob({
      ...job,
      assigned_equipment_ids: job.assigned_equipment_ids || [],
      assigned_employee_ids: job.assigned_employee_ids || []
    });
    setShowJobDialog(true);
  };

  const handleSaveEdit = async () => {
    if (!canEdit) {
      alert("Only administrators can edit job details.");
      return;
    }
    if (!editingJob || !selectedJob) return;

    const conflicts = checkResourceConflicts(editingJob, selectedJob.id);
    if (conflicts) {
      let message = "Cannot save changes due to resource conflicts:\n\n";
      if (conflicts.equipment.length > 0) {
        message += "Equipment conflicts:\n";
        conflicts.equipment.forEach(c => {
          message += `- ${c.name} is already assigned to "${c.job}"\n`;
        });
      }
      if (conflicts.employees.length > 0) {
        message += "\nEmployee conflicts:\n";
        conflicts.employees.forEach(c => {
          message += `- ${c.name} is already assigned to "${c.job}"\n`;
        });
      }
      alert(message);
      return;
    }

    setIsSaving(true);
    try {
      await Job.update(selectedJob.id, editingJob);
      setShowJobDialog(false);
      setSelectedJob(null);
      setEditingJob(null);
      loadData();
    } catch (error) {
      console.error("Error updating job:", error);
      alert("Failed to update job. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const getJobsForDate = useCallback((date) => {
    return filteredJobs.filter(job => {
      if (!job.start_date || !job.end_date) return false;
      const jobStart = parseISO(job.start_date);
      const jobEnd = parseISO(job.end_date);
      // Check if the job interval includes the given date
      const isJobActiveOnCurrentDay = isWithinInterval(date, { start: jobStart, end: jobEnd });

      // Check for specific delivery/pickup dates on the current day
      const isPortaPottyDeliveryToday = job.porta_potty_delivery_date && isSameDay(parseISO(job.porta_potty_delivery_date), date);
      const isPortaPottyPickupToday = job.porta_potty_pickup_date && isSameDay(parseISO(job.porta_potty_pickup_date), date);
      const isPlantDeliveryToday = job.plant_delivery_date && isSameDay(parseISO(job.plant_delivery_date), date);
      const isMaterialDeliveryToday = job.material_delivery_date && isSameDay(parseISO(job.material_delivery_date), date);

      return isJobActiveOnCurrentDay || isPortaPottyDeliveryToday || isPortaPottyPickupToday || isPlantDeliveryToday || isMaterialDeliveryToday;
    });
  }, [filteredJobs]);

  // Refactored getDailyJobs to use getJobsForDate
  const getDailyJobs = () => {
    const date = parseISO(selectedDate);
    return getJobsForDate(date);
  };

  const getEquipmentName = (equipmentId) => {
    const eq = equipment.find(e => e.id === equipmentId);
    return eq?.name || "Unknown Equipment";
  };

  const getEmployeeName = (userId) => { // Updated to use users
    if (!userId) return null;
    const user = users.find(u => u.id === userId); // Reverted from teamMemberProfiles.find(p => p.entity_id === userId)
    return user?.display_name || user?.full_name || null; // Reverted to user.display_name or user.full_name
  };

  const getCrewName = (crewId) => {
    const crew = crews.find(c => c.id === crewId);
    return crew?.name || "No Crew";
  };

  const getEquipmentNames = (equipmentIds) => {
    if (!equipmentIds || equipmentIds.length === 0) return [];
    return equipmentIds.map(id => {
      const eq = equipment.find(e => e.id === id);
      return eq?.name || "Unknown";
    });
  };

  const getEmployeeNames = (employeeIds) => { // Updated to use users
    if (!employeeIds || employeeIds.length === 0) return [];
    return employeeIds.map(id => {
      const user = users.find(u => u.id === id); // Reverted from teamMemberProfiles.find(p => p.entity_id === id)
      return user?.display_name || user?.full_name || "Unknown"; // Reverted to user.display_name or user.full_name
    });
  };

  const getDaysInCurrentView = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const days = [];
    let day = startDate;

    while (day <= endDate) {
      days.push(day);
      day = addDays(day, 1);
    }
    return days;
  };

  // New function to get daily log reminders for a given date (from previous day)
  const getDailyLogForPreviousDay = useCallback((date) => {
    const previousDay = subDays(date, 1);
    const previousDayStr = format(previousDay, 'yyyy-MM-dd');

    const jobsOnDate = getJobsForDate(date); // Jobs scheduled for the current date
    const logsForReminders = [];

    // Find daily logs from the *previous day* for jobs that are scheduled *on the current date*
    jobsOnDate.forEach(job => {
      const log = dailyLogs.find(l => l.job_id === job.id && l.log_date === previousDayStr);
      // Only include logs that have specific needs/lists for reminder
      if (log && (log.equipment_needs || log.material_needs || log.load_list)) {
        logsForReminders.push({ job, log });
      }
    });

    return logsForReminders;
  }, [dailyLogs, getJobsForDate]);


  // New functions for crew schedule delay
  const handleOpenDelayDialog = () => {
    if (!canEdit) {
      alert("Only administrators can delay crew schedules.");
      return;
    }
    setShowJobDialog(false); // Close job dialog if open
    setDelayCrewId("");
    setDelayFromDate(format(new Date(), 'yyyy-MM-dd'));
    setDelayDays(1);
    setShowDelayDialog(true);
  };

  const previewDelayImpact = () => {
    if (!delayCrewId || delayDays <= 0) {
      alert("Please select a crew and specify delay days greater than 0.");
      return;
    }

    const fromDate = parseISO(delayFromDate);
    const affected = jobs
      .filter(job => {
        if (job.assigned_crew_id !== delayCrewId) return false;
        if (!job.start_date) return false; // Jobs without start dates cannot be delayed in this context

        const jobStart = parseISO(job.start_date);
        const jobEnd = job.end_date ? parseISO(job.end_date) : null;

        // Condition 1: Job starts on or after the delay date (will be shifted)
        if (jobStart >= fromDate) return true;

        // Condition 2: Job is in progress, started before fromDate but ends on or after fromDate (will be extended)
        // Ensure end_date exists for this check
        if (jobEnd && jobStart < fromDate && jobEnd >= fromDate) return true;

        return false;
      })
      .map(job => {
        const jobStart = parseISO(job.start_date);
        // Determine if this job should be shifted or extended
        const isShifted = jobStart >= fromDate;

        return {
          ...job,
          isShifted,
        };
      });

    setAffectedJobsPreview(affected);
    setShowDelayConfirmation(true);
  };

  const confirmDelaySchedule = async () => {
    if (!canEdit) {
      alert("Only administrators can delay crew schedules.");
      return;
    }
    try {
      for (const job of affectedJobsPreview) {
        if (!job.start_date) continue; // Should not happen with the filter in preview

        const jobStart = parseISO(job.start_date);
        const updateData = {};

        if (job.isShifted) {
          // Job starts on or after delay date - shift both start and end dates
          updateData.start_date = format(addDays(jobStart, delayDays), 'yyyy-MM-dd');

          if (job.end_date) {
            const jobEnd = parseISO(job.end_date);
            updateData.end_date = format(addDays(jobEnd, delayDays), 'yyyy-MM-dd');
          }
        } else {
          // Job is in progress - keep start date but extend end date
          updateData.start_date = job.start_date; // Keep original start date

          if (job.end_date) {
            const jobEnd = parseISO(job.end_date);
            updateData.end_date = format(addDays(jobEnd, delayDays), 'yyyy-MM-dd');
          }
        }

        await Job.update(job.id, updateData);
      }

      alert(`Successfully processed ${affectedJobsPreview.length} job(s) with ${delayDays} day(s) delay`);
      setShowDelayDialog(false);
      setShowDelayConfirmation(false);
      setAffectedJobsPreview([]);
      setDelayCrewId("");
      setDelayFromDate(format(new Date(), 'yyyy-MM-dd'));
      setDelayDays(1);
      loadData();
    } catch (error) {
      console.error("Error delaying schedule:", error);
      alert("Failed to delay schedule. Please try again.");
    }
  };

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <Link to="/" className="text-decoration-none">
              <h1 className="text-green-700 mb-2 font-bold md:text-4xl hover:underline">Landscape Schedule</h1>
            </Link>
            <p className="text-gray-600">Visual calendar view of all jobs and resource assignments</p>
          </div>
          <div className="flex gap-2">
            {canEdit && (
              <Button
                onClick={handleOpenDelayDialog}
                className="bg-orange-600 hover:bg-orange-700 text-white shadow-md"
              >
                <Clock className="w-5 h-5 mr-2" />
                Delay Crew Schedule
              </Button>
            )}
            <Button
              onClick={() => {
                setSelectedDate(format(new Date(), 'yyyy-MM-dd'));
                setShowDailySchedule(true);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-md"
            >
              <CalendarDays className="w-5 h-5 mr-2" />
              Daily Schedule
            </Button>
          </div>
        </div>

        <Card className="border-none shadow-md mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-gray-400" />
                <Select value={filterCrew} onValueChange={setFilterCrew}>
                  <SelectTrigger className="w-48 border-gray-300">
                    <SelectValue placeholder="Filter by crew" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Crews</SelectItem>
                    {crews.map((crew) => (
                      <SelectItem key={crew.id} value={crew.id}>
                        {crew.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-gray-400" />
                <Select value={filterEquipment} onValueChange={setFilterEquipment}>
                  <SelectTrigger className="w-48 border-gray-300">
                    <SelectValue placeholder="Filter by equipment" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Equipment</SelectItem>
                    {equipment.map((eq) => (
                      <SelectItem key={eq.id} value={eq.id}>
                        {eq.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-gray-400" />
                <Select value={filterEmployee} onValueChange={setFilterEmployee}>
                  <SelectTrigger className="w-48 border-gray-300">
                    <SelectValue placeholder="Filter by employee" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Employees</SelectItem>
                    {users.map((user) => ( // Reverted from teamMemberProfiles to users
                      <SelectItem key={user.id} value={user.id}> {/* Reverted to user.id */}
                        {user.display_name || user.full_name} {/* Reverted to user.display_name or user.full_name */}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between mb-6">
              <Button
                variant="outline"
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
              <h2 className="text-2xl font-bold text-gray-900">
                {format(currentMonth, 'MMMM yyyy')}
              </h2>
              <Button
                variant="outline"
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>

            <div className="grid grid-cols-7 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="text-center font-semibold text-gray-700 py-2">
                  {day}
                </div>
              ))}
            </div>

            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="grid grid-cols-7">
                {getDaysInCurrentView().map((date, index) => {
                  const dateJobs = getJobsForDate(date);
                  const isToday = isSameDay(date, new Date());
                  const isCurrentMonth = isSameMonth(date, startOfMonth(currentMonth));
                  const logsForTomorrow = getDailyLogForPreviousDay(date); // Get daily logs for previous day for jobs on this date

                  return (
                    <div
                      key={index}
                      className={`min-h-32 border border-gray-200 p-2 ${
                        !isCurrentMonth ? 'bg-gray-50' : 'bg-white'
                      }`}
                    >
                      <div className={`text-sm font-medium mb-2 ${
                        isToday ? 'text-blue-600 font-bold' : 'text-gray-700'
                      }`}>
                        {format(date, 'd')}
                      </div>

                      {/* Show daily log reminders from previous day */}
                      {logsForTomorrow.length > 0 && (
                        <div className="mb-2 space-y-1">
                          {logsForTomorrow.map(({ job, log }) => (
                            <div key={log.id} className="text-xs bg-amber-50 border border-amber-200 rounded p-1">
                              <p className="font-semibold text-amber-900 truncate">{job.name}</p>
                              {log.equipment_needs && (
                                <p className="text-amber-700 truncate">🔧 {log.equipment_needs_details || 'Equipment needed'}</p>
                              )}
                              {log.material_needs && (
                                <p className="text-amber-700 truncate">📦 {log.material_needs_details || 'Materials needed'}</p>
                              )}
                              {log.load_list && (
                                <p className="text-amber-700 truncate">📋 Load: {log.load_list.substring(0, 30)}...</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Regular job entries */}
                      <div className="space-y-1">
                        {dateJobs.map((job) => {
                          const crew = crews.find(c => c.id === job.assigned_crew_id);
                          const colorClass = getCrewColor(crew);

                          const foreman = (job.assigned_employee_ids || [])
                            .map(empId => users.find(u => u.id === empId)) // Reverted to users.find(u => u.id === empId)
                            .find(user => user && (user.position?.toLowerCase().includes('foreman') || user.role?.toLowerCase().includes('foreman'))); // Adjusted to use user and check role/position

                          return (
                            <button
                              key={job.id}
                              onClick={() => handleJobClick(job)}
                              className={`w-full text-left px-2 py-1 rounded text-xs text-white ${colorClass} hover:opacity-80 transition-opacity`}
                            >
                              <p className="font-semibold truncate">{job.name}</p>
                              {foreman && (
                                <p className="text-xs opacity-90 truncate">{foreman.display_name || foreman.full_name}</p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-4 mt-6 pt-6 border-t border-gray-200">
              <div className="text-sm font-medium text-gray-700 mb-2 w-full">Crew Colors:</div>
              {crews.map((crew) => {
                const colorClass = getCrewColor(crew);
                return (
                  <div key={crew.id} className="flex items-center gap-2">
                    <div className={`w-4 h-4 rounded ${colorClass}`}></div>
                    <span className="text-sm text-gray-600">{crew.name}</span>
                  </div>
                );
              })}
              {crews.length === 0 && (
                <span className="text-sm text-gray-500">No crews configured</span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Delay Crew Schedule Dialog */}
        <Dialog open={showDelayDialog} onOpenChange={setShowDelayDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">Delay Crew Schedule</DialogTitle>
              <DialogDescription>
                Shift future jobs and extend in-progress jobs for a crew by specified days.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label htmlFor="delayCrew" className="text-sm font-medium text-gray-700">Select Crew *</label>
                <Select value={delayCrewId} onValueChange={setDelayCrewId} disabled={!canEdit}>
                  <SelectTrigger id="delayCrew" className="border-gray-300">
                    <SelectValue placeholder="Choose a crew" />
                  </SelectTrigger>
                  <SelectContent>
                    {crews.map((crew) => (
                      <SelectItem key={crew.id} value={crew.id}>
                        {crew.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label htmlFor="delayFromDate" className="text-sm font-medium text-gray-700">From Date *</label>
                <Input
                  id="delayFromDate"
                  type="date"
                  value={delayFromDate}
                  onChange={(e) => setDelayFromDate(e.target.value)}
                  className="border-gray-300"
                  disabled={!canEdit}
                />
                <p className="text-xs text-gray-500">
                  Jobs starting on or after this date will be shifted. Jobs in progress will be extended.
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="delayDays" className="text-sm font-medium text-gray-700">Delay by (days) *</label>
                <Input
                  id="delayDays"
                  type="number"
                  min="1"
                  value={delayDays}
                  onChange={(e) => setDelayDays(parseInt(e.target.value) || 1)}
                  className="border-gray-300"
                  disabled={!canEdit}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowDelayDialog(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={previewDelayImpact}
                disabled={!delayCrewId || delayDays <= 0 || !canEdit}
                className="bg-orange-600 hover:bg-orange-700 text-white"
              >
                Preview Impact
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Confirm Schedule Delay Dialog */}
        <Dialog open={showDelayConfirmation} onOpenChange={(open) => {
          setShowDelayConfirmation(open);
          if (!open) {
            setAffectedJobsPreview([]);
          }
        }}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-orange-600">Confirm Schedule Delay</DialogTitle>
              <DialogDescription>
                Review the jobs that will be affected by this delay. This action cannot be undone.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <p className="font-semibold text-gray-900 mb-2">Impact Summary:</p>
                <ul className="text-sm text-gray-700 space-y-1">
                  <li>• Crew: <strong>{crews.find(c => c.id === delayCrewId)?.name || "N/A"}</strong></li>
                  <li>• Starting from: <strong>{format(parseISO(delayFromDate), 'PPP')}</strong></li>
                  <li>• Delay by: <strong>{delayDays} day(s)</strong></li>
                  <li>• Affected jobs: <strong>{affectedJobsPreview.length}</strong></li>
                  <li>• Jobs to shift: <strong>{affectedJobsPreview.filter(j => j.isShifted).length}</strong></li>
                  <li>• Jobs to extend: <strong>{affectedJobsPreview.filter(j => !j.isShifted).length}</strong></li>
                </ul>
              </div>

              {affectedJobsPreview.length === 0 ? (
                <p className="text-center text-gray-500 py-8">
                  No jobs found for this crew from the selected date to be delayed.
                </p>
              ) : (
                <div className="space-y-2">
                  <p className="font-semibold text-gray-900">Jobs to be affected:</p>
                  {affectedJobsPreview.map((job) => {
                    if (!job.start_date) return null;

                    const jobStart = parseISO(job.start_date);
                    const jobEnd = job.end_date ? parseISO(job.end_date) : null;

                    let newStartDate, newEndDate;

                    if (job.isShifted) {
                      newStartDate = addDays(jobStart, delayDays);
                      newEndDate = jobEnd ? addDays(jobEnd, delayDays) : null;
                    } else {
                      newStartDate = jobStart; // Keep original
                      newEndDate = jobEnd ? addDays(jobEnd, delayDays) : null;
                    }

                    return (
                      <div key={job.id} className={`border rounded-lg p-3 ${
                        job.isShifted ? 'bg-blue-50 border-blue-200' : 'bg-purple-50 border-purple-200'
                      }`}>
                        <div className="flex items-start justify-between mb-2">
                          <p className="font-semibold text-gray-900">{job.name}</p>
                          <Badge className={job.isShifted ? 'bg-blue-600' : 'bg-purple-600'}>
                            {job.isShifted ? 'Shifted' : 'Extended'}
                          </Badge>
                        </div>
                        <div className="text-sm text-gray-600 space-y-1">
                          <p>
                            <span className="font-medium">Current:</span> {format(jobStart, 'MMM d, yyyy')}
                            {jobEnd && ` - ${format(jobEnd, 'MMM d, yyyy')}`}
                          </p>
                          <p className="text-orange-600 font-medium">
                            <span className="font-medium">New:</span> {format(newStartDate, 'MMM d, yyyy')}
                            {newEndDate && ` - ${format(newEndDate, 'MMM d, yyyy')}`}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowDelayConfirmation(false);
                  setAffectedJobsPreview([]);
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={confirmDelaySchedule}
                disabled={affectedJobsPreview.length === 0 || !canEdit}
                className="bg-orange-600 hover:bg-orange-700 text-white"
              >
                Confirm Delay
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={showDailySchedule} onOpenChange={setShowDailySchedule}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">Daily Schedule</DialogTitle>
              <DialogDescription>
                Overview of jobs, deliveries, and pickups for a selected day.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Select Date</label>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setSelectedDate(format(subDays(parseISO(selectedDate), 1), 'yyyy-MM-dd'))}
                    className="border-gray-300"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </Button>
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="border-gray-300 flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setSelectedDate(format(addDays(parseISO(selectedDate), 1), 'yyyy-MM-dd'))}
                    className="border-gray-300"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedDate(format(new Date(), 'yyyy-MM-dd'))}
                    className="border-gray-300"
                  >
                    Today
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                {getDailyJobs().length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-lg">
                    <CalendarDays className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No jobs scheduled for {format(parseISO(selectedDate), 'EEEE, MMMM do, yyyy')}</p>
                  </div>
                ) : (
                  getDailyJobs().map((job) => {
                    const crew = crews.find(c => c.id === job.assigned_crew_id);
                    const colorClass = getCrewColor(crew);
                    const date = parseISO(selectedDate);

                    return (
                      <Card key={job.id} className="border-2 shadow-sm">
                        <CardHeader className={`${colorClass} text-white rounded-t-lg p-4`}>
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="font-bold text-lg">{job.name}</h3>
                              <p className="text-sm opacity-90">
                                {crew?.name || "No Crew Assigned"}
                              </p>
                            </div>
                            {job.client && (
                              <Badge className="bg-white text-gray-800 border-0">
                                {job.client}
                              </Badge>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent className="p-6 space-y-4">
                          {job.location && (
                            <div className="flex items-center gap-2 text-gray-700">
                              <CalendarIcon className="w-4 h-4 text-gray-400" />
                              <span className="font-medium">Location:</span>
                              <span>{job.location}</span>
                            </div>
                          )}

                          {(job.porta_potty_delivery_date || job.porta_potty_pickup_date || job.plant_delivery_date || job.material_delivery_date) && (
                            <div className="pt-3 border-t border-gray-200">
                              <div className="text-sm font-medium text-gray-700 mb-2">Today's Deliveries/Pickups:</div>
                              <div className="space-y-1">
                                {job.plant_delivery_date && isSameDay(parseISO(job.plant_delivery_date), date) && (
                                  <Badge variant="outline" className="bg-green-50 border-green-200 text-green-700">
                                    🌱 Plant Delivery
                                  </Badge>
                                )}
                                {job.material_delivery_date && isSameDay(parseISO(job.material_delivery_date), date) && (
                                  <Badge variant="outline" className="bg-blue-50 border-blue-200 text-blue-700 ml-2">
                                    📦 Material Delivery
                                  </Badge>
                                )}
                                {job.porta_potty_delivery_date && isSameDay(parseISO(job.porta_potty_delivery_date), date) && (
                                  <Badge variant="outline" className="bg-amber-50 border-amber-200 text-amber-700 ml-2">
                                    🚽 Porta Potty Delivery
                                  </Badge>
                                )}
                                {job.porta_potty_pickup_date && isSameDay(parseISO(job.porta_potty_pickup_date), date) && (
                                  <Badge variant="outline" className="bg-red-50 border-red-200 text-red-700 ml-2">
                                    🚽 Porta Potty Pickup
                                  </Badge>
                                )}
                              </div>
                            </div>
                          )}

                          {job.assigned_employee_ids && job.assigned_employee_ids.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 text-gray-700 font-medium">
                                <Users className="w-5 h-5 text-indigo-600" />
                                <span>Assigned Employees:</span>
                              </div>
                              <div className="flex flex-wrap gap-2 ml-7">
                                {job.assigned_employee_ids.map((empId) => {
                                  const employeeName = getEmployeeName(empId);
                                  return employeeName ? (
                                    <Badge key={empId} variant="outline" className="bg-indigo-50 border-indigo-200 text-indigo-700">
                                      <UserIcon className="w-3 h-3 mr-1" />
                                      {employeeName}
                                    </Badge>
                                  ) : null;
                                })}
                              </div>
                            </div>
                          )}

                          {job.assigned_equipment_ids && job.assigned_equipment_ids.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 text-gray-700 font-medium">
                                <Wrench className="w-5 h-5 text-amber-600" />
                                <span>Assigned Equipment:</span>
                              </div>
                              <div className="flex flex-wrap gap-2 ml-7">
                                {job.assigned_equipment_ids.map((eqId) => (
                                  <Badge key={eqId} variant="outline" className="bg-amber-50 border-amber-200 text-amber-700">
                                    <Wrench className="w-3 h-3 mr-1" />
                                    {getEquipmentName(eqId)}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}

                          {job.description && (
                            <div className="pt-3 border-t border-gray-200">
                              <p className="text-sm text-gray-600">{job.description}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowDailySchedule(false)}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={showJobDialog} onOpenChange={setShowJobDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">
                {selectedJob?.name}
              </DialogTitle>
              <DialogDescription>
                {canEdit ? "View or edit job details and resource assignments." : "View job details and resource assignments."}
              </DialogDescription>
            </DialogHeader>

            {selectedJob && editingJob && (
              <div className="space-y-6 py-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Start Date</label>
                    <Input
                      type="date"
                      value={editingJob.start_date || ""}
                      onChange={(e) => setEditingJob({ ...editingJob, start_date: e.target.value })}
                      className="border-gray-300"
                      disabled={!canEdit}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">End Date</label>
                    <Input
                      type="date"
                      value={editingJob.end_date || ""}
                      onChange={(e) => setEditingJob({ ...editingJob, end_date: e.target.value })}
                      className="border-gray-300"
                      disabled={!canEdit}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Client</label>
                  <Input
                    value={editingJob.client || ""}
                    disabled
                    className="bg-gray-50"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Location</label>
                  <Input
                    value={editingJob.location || ""}
                    disabled
                    className="bg-gray-50"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Assigned Crew</label>
                  <Input
                    value={getCrewName(editingJob.assigned_crew_id)}
                    disabled
                    className="bg-gray-50"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Assigned Equipment</label>
                  <Input
                    value={getEquipmentNames(editingJob.assigned_equipment_ids).join(', ')}
                    disabled
                    className="bg-gray-50"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Assigned Employees</label>
                  <div className="space-y-1">
                    {(editingJob.assigned_employee_ids || []).map((empId) => {
                      const name = getEmployeeName(empId);
                      return name ? (
                        <div key={empId} className="text-sm text-gray-700 bg-gray-50 p-2 rounded">
                          {name}
                        </div>
                      ) : null;
                    })}
                    {(!editingJob.assigned_employee_ids || editingJob.assigned_employee_ids.length === 0) && (
                      <p className="text-sm text-gray-500">No employees assigned</p>
                    )}
                  </div>
                </div>

                {editingJob.work_order_link && (
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-2 block">Work Order</label>
                    <a
                      href={editingJob.work_order_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline text-sm"
                    >
                      View Work Order
                    </a>
                  </div>
                )}
                <div className="flex gap-3">
                  <Link
                    to={createPageUrl("JobDetails") + "?id=" + selectedJob?.id}
                    className="flex-1"
                  >
                    <Button variant="outline" className="w-full">
                      View Full Details
                    </Button>
                  </Link>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowJobDialog(false)}
              >
                Close
              </Button>
              {canEdit && (
                <>
                  <Button
                    variant="outline"
                    onClick={handleOpenDelayDialog}
                    className="border-amber-300 text-amber-700 hover:bg-amber-50"
                  >
                    <Clock className="w-4 h-4 mr-2" />
                    Delay Crew Schedule
                  </Button>
                  <Button
                    onClick={handleSaveEdit}
                    disabled={isSaving}
                    className="bg-amber-500 hover:bg-amber-600 text-white"
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
