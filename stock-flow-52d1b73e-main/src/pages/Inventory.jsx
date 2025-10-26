
import React, { useState, useEffect, useCallback } from "react";
import { InventoryItem } from "@/api/entities";
import { Job } from "@/api/entities";
import { InventoryConsumption } from "@/api/entities";
import { Category } from "@/api/entities";
import { Zone } from "@/api/entities";
import { Location } from "@/api/entities"; // Added Location import
import { User } from "@/api/entities"; // Keep User import for potential future use or if other entities need it
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Filter, TrendingDown, TrendingUp } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import ItemCard from "../components/inventory/ItemCard";
import ItemForm from "../components/inventory/ItemForm";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from
"@/components/ui/dialog";

export default function Inventory({ currentUser }) {
  const [items, setItems] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [zones, setZones] = useState([]);
  const [locations, setLocations] = useState([]); // Added locations state
  const [filteredItems, setFilteredItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [zoneFilter, setZoneFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");

  const [showAdjustDialog, setShowAdjustDialog] = useState(false);
  const [adjustingItem, setAdjustingItem] = useState(null);
  const [adjustAmount, setAdjustAmount] = useState(1);
  const [showConsumeDialog, setShowConsumeDialog] = useState(false);
  const [consumingItem, setConsumingItem] = useState(null);
  const [consumeQuantity, setConsumeQuantity] = useState(1);
  const [selectedJobForConsume, setSelectedJobForConsume] = useState("");
  const [consumeNotes, setConsumeNotes] = useState("");
  const [showBulkConsumeDialog, setShowBulkConsumeDialog] = useState(false);
  const [bulkConsumeItemId, setBulkConsumeItemId] = useState("");
  const [showReturnDialog, setShowReturnDialog] = useState(false);
  const [returnItemId, setReturnItemId] = useState("");
  const [returnJobId, setReturnJobId] = useState("");
  const [returnQuantity, setReturnQuantity] = useState(1);
  const [returnNotes, setReturnNotes] = useState("");

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();
  const isAdmin = accessLevel === 'admin';
  const canEdit = isAdmin; // Only admins can edit inventory items (create, update, adjust stock)
  const canConsumeReturn = true; // All users can consume/return
  const canSeeCosts = accessLevel === 'admin' || accessLevel === 'manager';

  const filterItems = useCallback(() => {
    let filtered = items;

    if (searchTerm) {
      filtered = filtered.filter((item) =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.sku?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter((item) => {
        // Handle both exact match and case-insensitive match
        return item.category && item.category.toLowerCase() === categoryFilter.toLowerCase();
      });
    }

    // Added zone filter
    if (zoneFilter !== "all") {
      filtered = filtered.filter((item) => {
        return item.zone && item.zone.toLowerCase() === zoneFilter.toLowerCase();
      });
    }

    if (locationFilter !== "all") {
      filtered = filtered.filter((item) => {
        // Get the zone of the item and check if that zone's location matches
        const itemZone = zones.find(z => z.name === item.zone);
        return itemZone && itemZone.location && itemZone.location.toLowerCase() === locationFilter.toLowerCase();
      });
    }

    setFilteredItems(filtered);
  }, [items, searchTerm, categoryFilter, zoneFilter, locationFilter, zones]); // Added zones to dependencies

  useEffect(() => {
    // Check for category and location filters in URL
    const urlParams = new URLSearchParams(window.location.search);
    const categoryParam = urlParams.get("category");
    const zoneParam = urlParams.get("zone");
    const locationParam = urlParams.get("location");

    if (categoryParam) {
      setCategoryFilter(categoryParam);
    }
    if (zoneParam) {
      setZoneFilter(zoneParam);
    }
    if (locationParam) {
      setLocationFilter(locationParam);
    }

    loadData();
  }, []);

  useEffect(() => {
    filterItems();
  }, [filterItems]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [itemsData, categoriesData, zonesData, locationsData] = await Promise.all([ // Removed userData
        InventoryItem.list("-updated_date"),
        Category.list(),
        Zone.list(), // Fetched Zone data
        Location.list(), // Fetched Location data
      ]);

      setItems(itemsData);
      setCategories(categoriesData);
      setZones(zonesData); // Set zones state
      setLocations(locationsData); // Set locations state

      // Load jobs separately with error handling
      try {
        const jobsData = await Job.list();
        setJobs(jobsData);
      } catch (error) {
        console.warn("Could not load jobs:", error);
        setJobs([]);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getZoneCapacity = (zoneName) => {
    const zone = zones.find(z => z.name === zoneName);
    return zone?.capacity || null;
  };

  const handleSave = async (itemData) => {
    setIsSaving(true);

    // Validate against zone capacity
    const zoneCapacity = getZoneCapacity(itemData.zone);
    if (zoneCapacity !== null && itemData.quantity > zoneCapacity) {
      alert(`Cannot save: Quantity (${itemData.quantity}) exceeds capacity (${zoneCapacity}) for zone '${itemData.zone}'`);
      setIsSaving(false);
      return;
    }

    if (editingItem) {
      await InventoryItem.update(editingItem.id, itemData);
    } else {
      await InventoryItem.create(itemData);
    }
    setShowForm(false);
    setEditingItem(null);
    setIsSaving(false);
    loadData();
  };

  const handleEdit = (item) => {
    if (!canEdit) return; // Prevent editing for non-admins
    setEditingItem(item);
    setShowForm(true);
  };

  const handleAdjustStock = (item, delta) => {
    if (!canEdit) return; // Prevent stock adjustment for non-admins
    setAdjustingItem(item);
    setAdjustAmount(Math.abs(delta));
    setShowAdjustDialog(true);
  };

  const confirmAdjustStock = async () => {
    if (!adjustingItem) return;

    const newQuantity = Math.max(0, adjustingItem.quantity + adjustAmount);

    // Check zone capacity
    const zoneCapacity = getZoneCapacity(adjustingItem.zone);
    if (zoneCapacity !== null && newQuantity > zoneCapacity) {
      alert(`Cannot adjust stock: New quantity (${newQuantity}) would exceed capacity (${zoneCapacity}) for zone '${adjustingItem.zone}'`);
      return;
    }

    await InventoryItem.update(adjustingItem.id, {
      ...adjustingItem,
      quantity: newQuantity
    });

    setShowAdjustDialog(false);
    setAdjustingItem(null);
    loadData();
  };

  const handleConsume = (item) => {
    setConsumingItem(item);
    setConsumeQuantity(1);
    setSelectedJobForConsume("");
    setConsumeNotes("");
    setShowConsumeDialog(true);
  };

  const confirmConsume = async () => {
    if (!consumingItem || !selectedJobForConsume || consumeQuantity <= 0) return;

    const selectedJob = jobs.find((j) => j.id === selectedJobForConsume);
    if (!selectedJob) return;

    const newQuantity = Math.max(0, consumingItem.quantity - consumeQuantity);
    const totalCost = (consumingItem.cost_per_unit || 0) * consumeQuantity;

    await InventoryItem.update(consumingItem.id, {
      ...consumingItem,
      quantity: newQuantity
    });

    await InventoryConsumption.create({
      item_id: consumingItem.id,
      item_name: consumingItem.name,
      item_sku: consumingItem.sku || "",
      job_id: selectedJob.id,
      job_name: selectedJob.name,
      quantity: consumeQuantity,
      unit: consumingItem.unit,
      cost_per_unit: consumingItem.cost_per_unit || 0,
      total_cost: totalCost,
      consumption_date: new Date().toISOString().split('T')[0],
      notes: consumeNotes
    });

    setShowConsumeDialog(false);
    setConsumingItem(null);
    loadData();
  };

  const handleBulkConsumeOpen = () => {
    setBulkConsumeItemId("");
    setSelectedJobForConsume("");
    setConsumeQuantity(1);
    setConsumeNotes("");
    setShowBulkConsumeDialog(true);
  };

  const confirmBulkConsume = async () => {
    if (!bulkConsumeItemId || !selectedJobForConsume || consumeQuantity <= 0) return;

    const selectedItem = items.find((i) => i.id === bulkConsumeItemId);
    const selectedJob = jobs.find((j) => j.id === selectedJobForConsume);

    if (!selectedItem || !selectedJob) return;
    if (consumeQuantity > selectedItem.quantity) {
      alert("Cannot consume more than available quantity");
      return;
    }

    const newQuantity = Math.max(0, selectedItem.quantity - consumeQuantity);
    const totalCost = (selectedItem.cost_per_unit || 0) * consumeQuantity;

    await InventoryItem.update(selectedItem.id, {
      ...selectedItem,
      quantity: newQuantity
    });

    await InventoryConsumption.create({
      item_id: selectedItem.id,
      item_name: selectedItem.name,
      item_sku: selectedItem.sku || "",
      job_id: selectedJob.id,
      job_name: selectedJob.name,
      quantity: consumeQuantity,
      unit: selectedItem.unit,
      cost_per_unit: selectedItem.cost_per_unit || 0,
      total_cost: totalCost,
      consumption_date: new Date().toISOString().split('T')[0],
      notes: consumeNotes
    });

    setShowBulkConsumeDialog(false);
    loadData();
  };

  const handleReturnOpen = () => {
    setReturnItemId("");
    setReturnJobId("");
    setReturnQuantity(1);
    setReturnNotes("");
    setShowReturnDialog(true);
  };

  const confirmReturn = async () => {
    if (!returnItemId || !returnJobId || returnQuantity <= 0) return;

    const selectedItem = items.find((i) => i.id === returnItemId);
    const selectedJob = jobs.find((j) => j.id === returnJobId);

    if (!selectedItem || !selectedJob) return;

    const newQuantity = selectedItem.quantity + returnQuantity;

    // Check zone capacity
    const zoneCapacity = getZoneCapacity(selectedItem.zone);
    if (zoneCapacity !== null && newQuantity > zoneCapacity) {
      alert(`Cannot return items: New quantity (${newQuantity}) would exceed capacity (${zoneCapacity}) for zone '${selectedItem.zone}'`);
      return;
    }

    const totalCost = (selectedItem.cost_per_unit || 0) * returnQuantity;

    await InventoryItem.update(selectedItem.id, {
      ...selectedItem,
      quantity: newQuantity
    });

    await InventoryConsumption.create({
      item_id: selectedItem.id,
      item_name: selectedItem.name,
      item_sku: selectedItem.sku || "",
      job_id: selectedJob.id,
      job_name: selectedJob.name,
      quantity: -returnQuantity,
      unit: selectedItem.unit,
      cost_per_unit: selectedItem.cost_per_unit || 0,
      total_cost: -totalCost,
      consumption_date: new Date().toISOString().split('T')[0],
      notes: `RETURN: ${returnNotes}`
    });

    setShowReturnDialog(false);
    loadData();
  };

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-green-700 mb-2 font-bold md:text-4xl">Inventory Management</h1>
            <p className="text-gray-600">
              {filteredItems.length} item{filteredItems.length !== 1 ? 's' : ''}
              {categoryFilter !== "all" && ` in ${categoryFilter}`}
              {zoneFilter !== "all" && ` in ${zoneFilter}`}
              {locationFilter !== "all" && ` at ${locationFilter}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {canConsumeReturn && (
              <>
                <Button
                  onClick={handleBulkConsumeOpen}
                  className="bg-blue-600 hover:bg-blue-700 text-white shadow-md">
                  <TrendingDown className="w-5 h-5 mr-2" />
                  Consume Item
                </Button>
                <Button
                  onClick={handleReturnOpen}
                  className="bg-green-600 hover:bg-green-700 text-white shadow-md">
                  <TrendingUp className="w-5 h-5 mr-2" />
                  Return Item
                </Button>
              </>
            )}
            {isAdmin &&
              <Button
                onClick={() => {
                  setEditingItem(null);
                  setShowForm(true);
                }}
                className="bg-amber-500 hover:bg-amber-600 text-white shadow-md">
                <Plus className="w-5 h-5 mr-2" />
                Add New Item
              </Button>
            }
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                placeholder="Search by name or SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-gray-300" />

            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-gray-400" />
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-48 border-gray-300">
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) =>
                    <SelectItem key={category.id} value={category.name}>
                      {category.name}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            {/* Added Zone Filter */}
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-gray-400" />
              <Select value={zoneFilter} onValueChange={setZoneFilter}>
                <SelectTrigger className="w-48 border-gray-300">
                  <SelectValue placeholder="Filter by zone" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Zones</SelectItem>
                  {zones.map((zone) => (
                    <SelectItem key={zone.id} value={zone.name}>
                      {zone.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-gray-400" />
              <Select value={locationFilter} onValueChange={setLocationFilter}>
                <SelectTrigger className="w-48 border-gray-300">
                  <SelectValue placeholder="Filter by location" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.name}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {showForm ?
          <ItemForm
            item={editingItem}
            onSave={handleSave}
            onCancel={() => {
              setShowForm(false);
              setEditingItem(null);
            }}
            isSaving={isSaving} /> :


          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {filteredItems.map((item) =>
                <ItemCard
                  key={item.id}
                  item={item}
                  onEdit={handleEdit}
                  onAdjustStock={handleAdjustStock}
                  onConsume={handleConsume}
                  zoneCapacity={getZoneCapacity(item.zone)}
                  canEdit={canEdit}
                />
              )}
            </AnimatePresence>
          </div>
        }

        {!showForm && filteredItems.length === 0 && !isLoading &&
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-10 h-10 text-gray-400" />
            </div>
            <p className="text-gray-500 text-lg">No items found</p>
            <p className="text-gray-400 mb-6">Try adjusting your search or filters</p>
          </div>
        }

        <Dialog open={showAdjustDialog} onOpenChange={setShowAdjustDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adjust Stock</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <p className="text-gray-600">
                Adjusting stock for: <strong>{adjustingItem?.name}</strong>
              </p>
              <div className="space-y-2">
                <label className="text-sm font-medium">Amount to Add</label>
                <Input
                  type="number"
                  min="1"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(parseInt(e.target.value) || 1)} />

              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Current: {adjustingItem?.quantity}</p>
                <p className="text-sm text-gray-600">
                  New: {(adjustingItem?.quantity || 0) + adjustAmount}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowAdjustDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={confirmAdjustStock}
                className="bg-amber-500 hover:bg-amber-600 text-white">

                Confirm
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showConsumeDialog} onOpenChange={setShowConsumeDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Consume Inventory for Job</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <p className="text-sm text-gray-500 mb-1">Item</p>
                <p className="font-semibold text-gray-900">{consumingItem?.name}</p>
                <p className="text-sm text-gray-500">Available: {consumingItem?.quantity} {consumingItem?.unit}</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Select Job *</label>
                <Select value={selectedJobForConsume} onValueChange={setSelectedJobForConsume}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a job" />
                  </SelectTrigger>
                  <SelectContent>
                    {jobs.filter((j) => j.status === 'active').map((job) => (
                      <SelectItem key={job.id} value={job.id}>
                        {job.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Quantity to Consume *</label>
                <Input
                  type="number"
                  min="1"
                  max={consumingItem?.quantity || 0}
                  value={consumeQuantity}
                  onChange={(e) => setConsumeQuantity(parseInt(e.target.value) || 1)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Notes</label>
                <Input
                  value={consumeNotes}
                  onChange={(e) => setConsumeNotes(e.target.value)}
                  placeholder="Optional notes..."
                />
              </div>

              {canSeeCosts && (
                <div className="bg-blue-50 p-4 rounded-lg space-y-1">
                  <p className="text-sm text-gray-700">
                    <strong>Cost per unit:</strong> ${consumingItem?.cost_per_unit?.toFixed(2) || 0}
                  </p>
                  <p className="text-sm text-gray-700">
                    <strong>Total cost:</strong> ${((consumingItem?.cost_per_unit || 0) * consumeQuantity).toFixed(2)}
                  </p>
                  <p className="text-sm text-gray-700">
                    <strong>Remaining stock:</strong> {Math.max(0, (consumingItem?.quantity || 0) - consumeQuantity)} {consumingItem?.unit}
                  </p>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowConsumeDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={confirmConsume}
                disabled={!selectedJobForConsume || consumeQuantity <= 0 || consumeQuantity > (consumingItem?.quantity || 0)}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Confirm Consumption
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showBulkConsumeDialog} onOpenChange={setShowBulkConsumeDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Consume Item to Job</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Item *</label>
                <Select value={bulkConsumeItemId} onValueChange={setBulkConsumeItemId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose an item" />
                  </SelectTrigger>
                  <SelectContent>
                    {items.filter((i) => i.quantity > 0).map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name} (Available: {item.quantity} {item.unit})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Select Job *</label>
                <Select value={selectedJobForConsume} onValueChange={setSelectedJobForConsume}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a job" />
                  </SelectTrigger>
                  <SelectContent>
                    {jobs.filter((j) => j.status === 'active').map((job) => (
                      <SelectItem key={job.id} value={job.id}>
                        {job.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Quantity to Consume *</label>
                <Input
                  type="number"
                  min="1"
                  max={items.find((i) => i.id === bulkConsumeItemId)?.quantity || 0}
                  value={consumeQuantity}
                  onChange={(e) => setConsumeQuantity(parseInt(e.target.value) || 1)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Notes</label>
                <Input
                  value={consumeNotes}
                  onChange={(e) => setConsumeNotes(e.target.value)}
                  placeholder="Optional notes..."
                />
              </div>

              {bulkConsumeItemId && canSeeCosts && (
                <div className="bg-blue-50 p-4 rounded-lg space-y-1">
                  <p className="text-sm text-gray-700">
                    <strong>Cost per unit:</strong> ${items.find((i) => i.id === bulkConsumeItemId)?.cost_per_unit?.toFixed(2) || 0}
                  </p>
                  <p className="text-sm text-gray-700">
                    <strong>Total cost:</strong> ${((items.find((i) => i.id === bulkConsumeItemId)?.cost_per_unit || 0) * consumeQuantity).toFixed(2)}
                  </p>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowBulkConsumeDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={confirmBulkConsume}
                disabled={!bulkConsumeItemId || !selectedJobForConsume || consumeQuantity <= 0}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Confirm Consumption
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showReturnDialog} onOpenChange={setShowReturnDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Return Item from Job</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Item *</label>
                <Select value={returnItemId} onValueChange={setReturnItemId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose an item" />
                  </SelectTrigger>
                  <SelectContent>
                    {items.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Select Job *</label>
                <Select value={returnJobId} onValueChange={setReturnJobId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a job" />
                  </SelectTrigger>
                  <SelectContent>
                    {jobs.map((job) => (
                      <SelectItem key={job.id} value={job.id}>
                        {job.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Quantity to Return *</label>
                <Input
                  type="number"
                  min="1"
                  value={returnQuantity}
                  onChange={(e) => setReturnQuantity(parseInt(e.target.value) || 1)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Notes</label>
                <Input
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder="Reason for return..."
                />
              </div>

              {returnItemId && canSeeCosts && (
                <div className="bg-green-50 p-4 rounded-lg space-y-1">
                  <p className="text-sm text-gray-700">
                    <strong>Cost per unit:</strong> ${items.find((i) => i.id === returnItemId)?.cost_per_unit?.toFixed(2) || 0}
                  </p>
                  <p className="text-sm text-gray-700">
                    <strong>Total cost credit:</strong> ${((items.find((i) => i.id === returnItemId)?.cost_per_unit || 0) * returnQuantity).toFixed(2)}
                  </p>
                  <p className="text-sm text-gray-700">
                    <strong>New stock:</strong> {(items.find((i) => i.id === returnItemId)?.quantity || 0) + returnQuantity} {items.find((i) => i.id === returnItemId)?.unit}
                  </p>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowReturnDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={confirmReturn}
                disabled={!returnItemId || !returnJobId || returnQuantity <= 0}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                Confirm Return
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>);

}
