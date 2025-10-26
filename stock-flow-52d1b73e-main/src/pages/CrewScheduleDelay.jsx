import React, { useState, useEffect } from "react";
import { Job } from "@/api/entities";
import { Crew } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, AlertTriangle, ArrowRight, Home } from "lucide-react";
import { format, parseISO, addDays } from "date-fns";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function CrewScheduleDelay({ currentUser }) {
  const [jobs, setJobs] = useState([]);
  const [crews, setCrews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [delayCrewId, setDelayCrewId] = useState("");
  const [delayFromDate, setDelayFromDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [delayDays, setDelayDays] = useState(1);
  const [affectedJobsPreview, setAffectedJobsPreview] = useState([]);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [jobsData, crewsData] = await Promise.all([
        Job.list("start_date"),
        Crew.list()
      ]);
      setJobs(jobsData);
      setCrews(crewsData);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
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
        if (!job.start_date) return false;
        
        const jobStart = parseISO(job.start_date);
        const jobEnd = job.end_date ? parseISO(job.end_date) : null;
        
        // Include jobs that start on or after the delay date
        if (jobStart >= fromDate) return true;
        
        // Include jobs that are in progress (started before delay date but end on or after delay date)
        if (jobEnd && jobStart < fromDate && jobEnd >= fromDate) return true;
        
        return false;
      })
      .map(job => {
        const jobStart = parseISO(job.start_date);
        const jobEnd = job.end_date ? parseISO(job.end_date) : null;
        
        // Determine if this job should be shifted or extended
        const isShifted = jobStart >= fromDate;
        
        return {
          ...job,
          isShifted,
          displayType: isShifted ? 'Shifted' : 'Extended'
        };
      });

    setAffectedJobsPreview(affected);
    setShowConfirmation(true);
  };

  const confirmDelaySchedule = async () => {
    setIsProcessing(true);
    try {
      for (const job of affectedJobsPreview) {
        if (!job.start_date) continue;
        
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
          updateData.start_date = job.start_date;
          
          if (job.end_date) {
            const jobEnd = parseISO(job.end_date);
            updateData.end_date = format(addDays(jobEnd, delayDays), 'yyyy-MM-dd');
          }
        }

        await Job.update(job.id, updateData);
      }

      alert(`Successfully processed ${affectedJobsPreview.length} job(s) with ${delayDays} day(s) delay`);
      setShowConfirmation(false);
      setAffectedJobsPreview([]);
      setDelayCrewId("");
      setDelayFromDate(format(new Date(), 'yyyy-MM-dd'));
      setDelayDays(1);
      await loadData();
    } catch (error) {
      console.error("Error delaying schedule:", error);
      alert("Failed to delay schedule. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const getCrewName = (crewId) => {
    const crew = crews.find(c => c.id === crewId);
    return crew?.name || "Unknown Crew";
  };

  if (accessLevel !== 'admin' && accessLevel !== 'manager') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <p className="text-gray-700 text-lg font-semibold mb-2">Access Denied</p>
          <p className="text-gray-500">You do not have permission to view this page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Link to={createPageUrl("Home")} className="text-sm text-gray-500 hover:text-gray-700 flex items-center mb-2">
            <Home className="w-4 h-4 mr-1" /> Home
          </Link>
          <h1 className="text-3xl md:text-4xl font-bold text-green-700 mb-2">Crew Schedule Delay</h1>
          <p className="text-gray-600">Shift future jobs and extend in-progress jobs for a crew</p>
        </div>

        {!showConfirmation ? (
          <Card className="border-none shadow-md">
            <CardHeader className="border-b border-gray-100">
              <CardTitle>Delay Configuration</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-5">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">Select Crew *</label>
                  <Select value={delayCrewId} onValueChange={setDelayCrewId}>
                    <SelectTrigger>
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

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">From Date *</label>
                  <Input
                    type="date"
                    value={delayFromDate}
                    onChange={(e) => setDelayFromDate(e.target.value)}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Jobs starting on/after this date will be shifted. Jobs in progress will be extended.
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">Delay by (days) *</label>
                  <Input
                    type="number"
                    min="1"
                    value={delayDays}
                    onChange={(e) => setDelayDays(parseInt(e.target.value) || 1)}
                  />
                </div>

                <Button
                  onClick={previewDelayImpact}
                  disabled={!delayCrewId || delayDays <= 0}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white"
                >
                  <Clock className="w-4 h-4 mr-2" />
                  Preview Impact
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-none shadow-md">
            <CardHeader className="border-b border-gray-100">
              <CardTitle>Confirm Delay - {affectedJobsPreview.length} Job(s) Affected</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4 mb-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm font-medium text-blue-900">
                    Crew: <strong>{getCrewName(delayCrewId)}</strong>
                  </p>
                  <p className="text-sm text-blue-800">
                    From Date: <strong>{format(parseISO(delayFromDate), 'MMM d, yyyy')}</strong>
                  </p>
                  <p className="text-sm text-blue-800">
                    Delay: <strong>{delayDays} day(s)</strong>
                  </p>
                </div>

                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {affectedJobsPreview.map((job) => (
                    <div key={job.id} className="border border-gray-200 rounded-lg p-4 bg-white">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h4 className="font-semibold text-gray-900">{job.name}</h4>
                          <Badge className={job.isShifted ? "bg-blue-100 text-blue-800" : "bg-green-100 text-green-800"}>
                            {job.displayType}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Calendar className="w-4 h-4" />
                        <span>
                          {job.start_date && format(parseISO(job.start_date), 'MMM d')}
                          {job.end_date && ` - ${format(parseISO(job.end_date), 'MMM d')}`}
                        </span>
                        <ArrowRight className="w-4 h-4 text-amber-500" />
                        <span className="font-medium text-amber-600">
                          {job.isShifted ? (
                            <>
                              {format(addDays(parseISO(job.start_date), delayDays), 'MMM d')}
                              {job.end_date && ` - ${format(addDays(parseISO(job.end_date), delayDays), 'MMM d')}`}
                            </>
                          ) : (
                            <>
                              {format(parseISO(job.start_date), 'MMM d')}
                              {job.end_date && ` - ${format(addDays(parseISO(job.end_date), delayDays), 'MMM d')}`}
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowConfirmation(false);
                    setAffectedJobsPreview([]);
                  }}
                  disabled={isProcessing}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={confirmDelaySchedule}
                  disabled={isProcessing}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                >
                  {isProcessing ? 'Processing...' : 'Confirm Delay'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}