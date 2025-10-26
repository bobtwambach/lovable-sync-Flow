
import React, { useState, useEffect, useCallback } from "react";
import { InventoryConsumption } from "@/api/entities";
import { Job } from "@/api/entities";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, FileText, Calendar, DollarSign, Package, TrendingDown, Download } from "lucide-react";
import { format } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

export default function ConsumptionReport({ currentUser }) {
  const [consumptions, setConsumptions] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedJob, setSelectedJob] = useState("all");
  const [jobStatusFilter, setJobStatusFilter] = useState("all"); // all, active, archived
  const [showOnlyReconciliation, setShowOnlyReconciliation] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [filteredConsumptions, setFilteredConsumptions] = useState([]);

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();
  const canExport = accessLevel === 'admin';
  const canSeeCosts = accessLevel === 'admin' || accessLevel === 'manager';

  const filterConsumptions = useCallback(() => {
    let filtered = consumptions;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter((c) =>
        c.job_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.item_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.item_sku?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Job filter
    if (selectedJob !== "all") {
      filtered = filtered.filter((c) => c.job_id === selectedJob);
    }

    // Job status filter (active/archived)
    if (jobStatusFilter !== "all") {
      filtered = filtered.filter((c) => {
        if (c.job_id === "RECONCILIATION") return true; // Always show reconciliation
        const job = jobs.find(j => j.id === c.job_id);
        if (!job) return false;
        
        if (jobStatusFilter === "active") {
          return !job.is_archived;
        } else if (jobStatusFilter === "archived") {
          return job.is_archived;
        }
        return true;
      });
    }

    // Reconciliation filter
    if (showOnlyReconciliation) {
      filtered = filtered.filter((c) => c.job_id === "RECONCILIATION");
    }

    // Date range filter
    if (dateFrom) {
      filtered = filtered.filter((c) => {
        if (!c.consumption_date) return false;
        return c.consumption_date >= dateFrom;
      });
    }

    if (dateTo) {
      filtered = filtered.filter((c) => {
        if (!c.consumption_date) return false;
        return c.consumption_date <= dateTo;
      });
    }

    setFilteredConsumptions(filtered);
  }, [consumptions, searchTerm, selectedJob, jobStatusFilter, showOnlyReconciliation, dateFrom, dateTo, jobs]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterConsumptions();
  }, [filterConsumptions]);

  const loadData = async () => {
    setIsLoading(true);
    const [consumptionsData, jobsData] = await Promise.all([
      InventoryConsumption.list("-consumption_date"),
      Job.list()
    ]);
    setConsumptions(consumptionsData);
    setJobs(jobsData);
    setIsLoading(false);
  };

  const getTotalCost = () => {
    return filteredConsumptions.reduce((sum, c) => sum + (c.total_cost || 0), 0);
  };

  const getTotalQuantity = () => {
    return filteredConsumptions.reduce((sum, c) => sum + (c.quantity || 0), 0);
  };

  const getJobConsumptionSummary = () => {
    const summary = {};
    filteredConsumptions.forEach((c) => {
      if (!summary[c.job_name]) {
        summary[c.job_name] = { items: 0, totalCost: 0 };
      }
      summary[c.job_name].items += 1;
      summary[c.job_name].totalCost += c.total_cost || 0;
    });
    return Object.entries(summary).sort((a, b) => b[1].totalCost - a[1].totalCost);
  };

  const getAvailableJobs = () => {
    if (jobStatusFilter === "all") {
      return jobs;
    } else if (jobStatusFilter === "active") {
      return jobs.filter(j => !j.is_archived);
    } else if (jobStatusFilter === "archived") {
      return jobs.filter(j => j.is_archived);
    }
    return jobs;
  };

  const exportToCSV = () => {
    if (filteredConsumptions.length === 0) return;

    const headers = [
      "Date",
      "Item Name",
      "SKU",
      "Job Name",
      "Job Status",
      "Quantity",
      "Unit",
      "Cost Per Unit",
      "Total Cost",
      "Notes"
    ];

    const rows = filteredConsumptions.map((consumption) => {
      const job = jobs.find(j => j.id === consumption.job_id);
      const jobStatus = job?.is_archived ? "Archived" : (job?.status || "N/A");
      
      return [
        consumption.consumption_date ? format(new Date(consumption.consumption_date), "MM/dd/yyyy") : "N/A",
        consumption.item_name || "",
        consumption.item_sku || "",
        consumption.job_name || "",
        jobStatus,
        consumption.quantity || 0,
        consumption.unit || "",
        (consumption.cost_per_unit || 0).toFixed(2),
        (consumption.total_cost || 0).toFixed(2),
        (consumption.notes || "").replace(/,/g, ";") // Replace commas to avoid CSV issues
      ];
    });

    const csvContent =
      headers.join(",") + "\n" + rows.map((e) => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `consumption_report_${format(new Date(), "yyyy-MM-dd")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-green-700 mb-2">Consumption Report</h1>
            <p className="text-gray-600">Track inventory usage across jobs</p>
          </div>
          {canExport && (
            <Button
              onClick={exportToCSV}
              className="bg-green-600 hover:bg-green-700 text-white shadow-md"
            >
              <Download className="w-5 h-5 mr-2" />
              Export to CSV
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="border-none shadow-md">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Total Items Consumed</p>
                  <p className="text-2xl font-bold text-gray-900">{getTotalQuantity()}</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-xl">
                  <Package className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          {canSeeCosts && (
            <Card className="border-none shadow-md">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Total Cost</p>
                    <p className="text-2xl font-bold text-gray-900">${getTotalCost().toFixed(2)}</p>
                  </div>
                  <div className="p-3 bg-green-100 rounded-xl">
                    <DollarSign className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="border-none shadow-md">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Transactions</p>
                  <p className="text-2xl font-bold text-gray-900">{filteredConsumptions.length}</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-xl">
                  <FileText className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Active Jobs</p>
                  <p className="text-2xl font-bold text-gray-900">{jobs.filter((j) => j.status === 'active' && !j.is_archived).length}</p>
                </div>
                <div className="p-3 bg-amber-100 rounded-xl">
                  <TrendingDown className="w-6 h-6 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2">
            <Card className="border-none shadow-md">
              <CardHeader className="border-b border-gray-100 p-6">
                <CardTitle className="text-xl font-bold">Consumption History</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4 mb-6">
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1 relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      <Input
                        placeholder="Search by job name, item name, or SKU..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 border-gray-300"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Select value={jobStatusFilter} onValueChange={setJobStatusFilter}>
                      <SelectTrigger className="border-gray-300">
                        <SelectValue placeholder="Job Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Jobs</SelectItem>
                        <SelectItem value="active">Active Jobs</SelectItem>
                        <SelectItem value="archived">Archived Jobs</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select value={selectedJob} onValueChange={setSelectedJob}>
                      <SelectTrigger className="border-gray-300">
                        <SelectValue placeholder="Filter by specific job" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Jobs</SelectItem>
                        {getAvailableJobs().map((job) => (
                          <SelectItem key={job.id} value={job.id}>
                            {job.name} {job.is_archived ? "(Archived)" : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">From Date</label>
                      <Input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        className="border-gray-300"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">To Date</label>
                      <Input
                        type="date"
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                        className="border-gray-300"
                      />
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <Checkbox
                      id="reconciliation"
                      checked={showOnlyReconciliation}
                      onCheckedChange={setShowOnlyReconciliation}
                    />
                    <label
                      htmlFor="reconciliation"
                      className="text-sm font-medium text-purple-900 cursor-pointer"
                    >
                      Show only reconciliation records
                    </label>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50">
                        <TableHead>Date</TableHead>
                        <TableHead>Item</TableHead>
                        <TableHead>Job</TableHead>
                        <TableHead>Quantity</TableHead>
                        {canSeeCosts && <TableHead>Cost</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredConsumptions.map((consumption) => {
                        const isReconciliation = consumption.job_id === "RECONCILIATION";
                        const job = jobs.find(j => j.id === consumption.job_id);
                        
                        return (
                          <TableRow key={consumption.id} className="hover:bg-gray-50">
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-gray-400" />
                                {consumption.consumption_date ? format(new Date(consumption.consumption_date), "MMM d, yyyy") : "N/A"}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium text-gray-900">{consumption.item_name}</p>
                                {consumption.item_sku && (
                                  <p className="text-sm text-gray-500">SKU: {consumption.item_sku}</p>
                                )}
                                {consumption.notes && (
                                  <p className="text-xs text-gray-500 mt-1 italic">{consumption.notes}</p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col gap-1">
                                <Badge 
                                  variant="outline" 
                                  className={`font-medium w-fit ${isReconciliation ? 'bg-purple-100 text-purple-800 border-purple-200' : ''}`}
                                >
                                  {consumption.job_name}
                                </Badge>
                                {job && job.is_archived && (
                                  <Badge variant="outline" className="text-xs bg-gray-100 text-gray-600 border-gray-200 w-fit">
                                    Archived
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="font-medium">{consumption.quantity} {consumption.unit}</span>
                            </TableCell>
                            {canSeeCosts && (
                              <TableCell>
                                <span className="font-semibold text-green-600">
                                  ${(consumption.total_cost || 0).toFixed(2)}
                                </span>
                              </TableCell>
                            )}
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>

                  {filteredConsumptions.length === 0 && (
                    <div className="text-center py-12">
                      <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500">No consumption records found</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {canSeeCosts && (
            <div>
              <Card className="border-none shadow-md">
                <CardHeader className="border-b border-gray-100 p-6">
                  <CardTitle className="text-xl font-bold">Top Jobs by Cost</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="space-y-4">
                    {getJobConsumptionSummary().slice(0, 10).map(([jobName, data], index) => (
                      <div key={jobName} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            ['bg-blue-100', 'bg-green-100', 'bg-purple-100', 'bg-orange-100', 'bg-pink-100'][index % 5]
                          }`}>
                            <span className={`text-sm font-medium ${
                              ['text-blue-600', 'text-green-600', 'text-purple-600', 'text-orange-600', 'text-pink-600'][index % 5]
                            }`}>
                              {index + 1}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 text-sm">{jobName}</p>
                            <p className="text-xs text-gray-500">{data.items} items</p>
                          </div>
                        </div>
                        <p className="font-semibold text-gray-900">${data.totalCost.toFixed(2)}</p>
                      </div>
                    ))}
                    {getJobConsumptionSummary().length === 0 && (
                      <p className="text-center text-gray-500 py-8">No data available</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
