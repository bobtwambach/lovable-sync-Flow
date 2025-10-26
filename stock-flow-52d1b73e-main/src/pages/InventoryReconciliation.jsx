
import React, { useState, useEffect } from "react";
import { InventoryItem } from "@/api/entities";
import { InventoryConsumption } from "@/api/entities";
import { Location } from "@/api/entities";
import { Zone } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, CheckCircle2, Settings, Search, Package, Filter } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { format } from "date-fns";

export default function InventoryReconciliation({ currentUser }) {
  const [items, setItems] = useState([]);
  const [zones, setZones] = useState([]);
  const [locations, setLocations] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [locationFilter, setLocationFilter] = useState("all");
  const [selectedItem, setSelectedItem] = useState(null);
  const [physicalCount, setPhysicalCount] = useState(0);
  const [reconciliationNotes, setReconciliationNotes] = useState("");
  const [showReconcileDialog, setShowReconcileDialog] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();
  const canAccess = accessLevel === 'admin' || accessLevel === 'manager';

  useEffect(() => {
    // Only load data if the user has appropriate access
    if (canAccess) {
      loadData();
    }
  }, [accessLevel, canAccess]);

  useEffect(() => {
    let filtered = items;

    if (searchTerm) {
      filtered = filtered.filter((item) =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.sku?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (locationFilter !== "all") {
      filtered = filtered.filter((item) => {
        const itemZone = zones.find(z => z.name === item.zone);
        return itemZone && itemZone.location === locationFilter;
      });
    }

    setFilteredItems(filtered);
  }, [items, searchTerm, locationFilter, zones]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [itemsData, zonesData, locationsData] = await Promise.all([
        InventoryItem.list("-updated_date"),
        Zone.list(),
        Location.list()
      ]);
      setItems(itemsData);
      setZones(zonesData);
      setLocations(locationsData);
    } catch (error) {
      console.error("Failed to load inventory data:", error);
      // Optionally, show an error message to the user
    } finally {
      setIsLoading(false);
    }
  };

  const handleReconcileClick = (item) => {
    setSelectedItem(item);
    setPhysicalCount(item.quantity);
    setReconciliationNotes("");
    setShowReconcileDialog(true);
  };

  const handleReconcile = async () => {
    if (!selectedItem) return;

    setIsSaving(true);
    try {
      const difference = physicalCount - selectedItem.quantity;
      const reconciliationTime = new Date();
      const userName = currentUser?.full_name || currentUser?.email || 'Unknown User';

      // Update inventory item with physical count
      await InventoryItem.update(selectedItem.id, {
        ...selectedItem,
        quantity: physicalCount
      });

      // Log the adjustment in InventoryConsumption
      if (difference !== 0) {
        const detailedNotes = `RECONCILIATION by ${userName} on ${format(reconciliationTime, 'MMM d, yyyy')} at ${format(reconciliationTime, 'h:mm a')}
${reconciliationNotes ? `\nNotes: ${reconciliationNotes}` : ''}
System Count: ${selectedItem.quantity}, Physical Count: ${physicalCount}, Difference: ${difference > 0 ? '+' : ''}${difference}`;

        await InventoryConsumption.create({
          item_id: selectedItem.id,
          item_name: selectedItem.name,
          item_sku: selectedItem.sku || "",
          job_id: "RECONCILIATION",
          job_name: "Inventory Reconciliation",
          quantity: -difference, // Negative difference means consumption, positive means addition
          unit: selectedItem.unit,
          cost_per_unit: selectedItem.cost_per_unit || 0,
          total_cost: -difference * (selectedItem.cost_per_unit || 0),
          consumption_date: format(reconciliationTime, 'yyyy-MM-dd'),
          notes: detailedNotes
        });
      }

      setShowReconcileDialog(false);
      setSelectedItem(null);
      await loadData(); // Reload data to reflect changes
    } catch (error) {
      console.error("Failed to reconcile inventory:", error);
      // Optionally, show an error message to the user
    } finally {
      setIsSaving(false);
    }
  };

  if (!canAccess) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <p className="text-gray-700 text-lg font-semibold mb-2">Access Denied</p>
          <p className="text-gray-500">Only administrators and managers can access inventory reconciliation.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-green-700 mb-2">Inventory Reconciliation</h1>
          <p className="text-gray-600">Adjust inventory quantities to match physical counts</p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-blue-500 rounded-lg">
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-blue-900 mb-2">About Reconciliation</h3>
              <p className="text-blue-800 text-sm mb-3">
                Use this feature to adjust inventory quantities based on physical counts during audits or stock checks.
              </p>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Enter the actual physical count for each item</li>
                <li>• The system will automatically calculate the difference</li>
                <li>• All adjustments are logged with user, date, and time</li>
                <li>• Add notes to explain the reason for the adjustment</li>
              </ul>
            </div>
          </div>
        </div>

        <Card className="border-none shadow-md mb-8">
          <CardHeader className="border-b border-gray-100 p-6">
            <CardTitle className="text-xl font-bold">Search and Filter Items</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  placeholder="Search by name or SKU..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 border-gray-300"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-gray-400" />
                <Select value={locationFilter} onValueChange={setLocationFilter}>
                  <SelectTrigger className="w-full md:w-48 border-gray-300">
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
          </CardContent>
        </Card>

        <Card className="border-none shadow-md">
          <CardHeader className="border-b border-gray-100 p-6">
            <CardTitle className="text-xl font-bold">
              {locationFilter !== "all" ? `Items in ${locationFilter}` : 'All Inventory Items'}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {isLoading ? (
              <div className="text-center py-12">
                <p className="text-gray-500">Loading items...</p>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No items found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead>Item</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>Zone</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Current Quantity</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredItems.map((item) => {
                      const itemZone = zones.find(z => z.name === item.zone);
                      return (
                        <TableRow key={item.id} className="hover:bg-gray-50">
                          <TableCell>
                            <p className="font-medium text-gray-900">{item.name}</p>
                          </TableCell>
                          <TableCell>
                            <span className="text-gray-600">{item.sku || 'N/A'}</span>
                          </TableCell>
                          <TableCell>
                            <span className="text-gray-600">{item.zone || 'N/A'}</span>
                          </TableCell>
                          <TableCell>
                            <span className="text-gray-600">{itemZone?.location || 'N/A'}</span>
                          </TableCell>
                          <TableCell>
                            <span className="font-semibold text-gray-900">{item.quantity}</span>
                          </TableCell>
                          <TableCell>
                            <span className="text-gray-600">{item.unit}</span>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleReconcileClick(item)}
                              className="border-purple-300 text-purple-700 hover:bg-purple-50"
                            >
                              Reconcile
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={showReconcileDialog} onOpenChange={setShowReconcileDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Reconcile Inventory</DialogTitle>
              <DialogDescription>
                Adjust stock quantity based on physical count
              </DialogDescription>
            </DialogHeader>
            <div className="py-6 space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-500 mb-1">Item</p>
                <p className="font-bold text-gray-900">{selectedItem?.name}</p>
                {selectedItem?.sku && (
                  <p className="text-sm text-gray-500">SKU: {selectedItem.sku}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">System Count</p>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">{selectedItem?.quantity}</p>
                    <p className="text-xs text-gray-500">{selectedItem?.unit}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Physical Count *</p>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={physicalCount}
                    onChange={(e) => setPhysicalCount(parseFloat(e.target.value) || 0)}
                    className="border-gray-300"
                  />
                </div>
              </div>

              {selectedItem && physicalCount !== selectedItem.quantity && (
                <div
                  className={`p-4 rounded-lg border-2 ${
                    physicalCount > selectedItem.quantity
                      ? 'bg-green-50 border-green-200'
                      : 'bg-red-50 border-red-200'
                  }`}
                >
                  <p className="text-sm font-medium mb-1">
                    {physicalCount > selectedItem.quantity ? 'Adding:' : 'Removing:'}
                  </p>
                  <p className="text-2xl font-bold">
                    {Math.abs(physicalCount - selectedItem.quantity)} {selectedItem.unit}
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Notes</label>
                <Textarea
                  value={reconciliationNotes}
                  onChange={(e) => setReconciliationNotes(e.target.value)}
                  placeholder="Reason for adjustment (e.g., Annual audit, Found missing items, Damaged goods)"
                  className="h-24 border-gray-300"
                />
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="text-sm text-amber-800">
                  <strong>Important:</strong> This adjustment will be logged with your name, date, and time in the consumption report.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowReconcileDialog(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button
                onClick={handleReconcile}
                disabled={isSaving}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                {isSaving ? 'Saving...' : 'Confirm Reconciliation'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
