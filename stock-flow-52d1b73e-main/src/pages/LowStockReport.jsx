
import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { InventoryItem } from "@/api/entities";
import { Job } from "@/api/entities";
import { InventoryConsumption } from "@/api/entities";
import { Category } from "@/api/entities";
import { Zone } from "@/api/entities";
import { Location } from "@/api/entities";
import { Supplier } from "@/api/entities";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Search, AlertTriangle, FileDown, Tag, MapPin, DollarSign, Package, Layers, Building, User, Phone, Mail, MapPin as LocationIcon, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import StatCard from "@/components/inventory/StatCard";
import ItemForm from "@/components/inventory/ItemForm";
import { createPageUrl } from "@/utils";

export default function LowStockReport({ currentUser }) {
  const [inventoryItems, setInventoryItems] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [zones, setZones] = useState([]);
  const [locations, setLocations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedSupplier, setSelectedSupplier] = useState("all");
  const [selectedLocation, setSelectedLocation] = useState("all");

  const [showItemDialog, setShowItemDialog] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [showSupplierDialog, setShowSupplierDialog] = useState(false);
  const [supplierDetails, setSupplierDetails] = useState(null);
  const [isLoadingSupplier, setIsLoadingSupplier] = useState(false);

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();
  const canExport = accessLevel === 'admin';

  const filterAndSetItems = useCallback(() => {
    let currentFiltered = inventoryItems.filter(
      (item) => item.quantity <= item.min_quantity
    );

    if (searchTerm) {
      currentFiltered = currentFiltered.filter(
        (item) =>
          item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.sku?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedCategory !== "all") {
      currentFiltered = currentFiltered.filter(
        (item) => item.category === selectedCategory
      );
    }

    if (selectedSupplier !== "all") {
      currentFiltered = currentFiltered.filter(
        (item) => item.supplier === selectedSupplier
      );
    }

    if (selectedLocation !== "all") {
      currentFiltered = currentFiltered.filter((item) => {
        const itemZone = zones.find(z => z.name === item.zone);
        return itemZone && itemZone.location === selectedLocation;
      });
    }

    setFilteredItems(currentFiltered);
  }, [inventoryItems, searchTerm, selectedCategory, selectedSupplier, selectedLocation, zones]);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      const [itemsData, categoriesData, zonesData, locationsData] = await Promise.all([
        InventoryItem.list("-updated_date"),
        Category.list(),
        Zone.list(),
        Location.list()
      ]);
      setInventoryItems(itemsData);
      setCategories(categoriesData);
      setZones(zonesData);
      setLocations(locationsData);
      setIsLoading(false);
    };
    loadData();
  }, []);

  useEffect(() => {
    filterAndSetItems();
  }, [filterAndSetItems]);

  const groupItemsBySupplier = useCallback(() => {
    const grouped = {};

    filteredItems.forEach((item) => {
      const supplier = item.supplier || "No Supplier Assigned";
      if (!grouped[supplier]) {
        grouped[supplier] = [];
      }
      grouped[supplier].push(item);
    });

    return Object.entries(grouped).sort((a, b) => {
      if (a[0] === "No Supplier Assigned") return 1;
      if (b[0] === "No Supplier Assigned") return -1;
      return a[0].localeCompare(b[0]);
    });
  }, [filteredItems]);

  const getSupplierStats = useCallback((items) => {
    const totalItems = items.length;
    const totalShortage = items.reduce((sum, item) => sum + Math.max(0, item.min_quantity - item.quantity), 0);
    const totalValue = items.reduce((sum, item) => sum + Math.max(0, item.min_quantity - item.quantity) * (item.cost_per_unit || 0), 0);

    return { totalItems, totalShortage, totalValue };
  }, []);

  const handleItemClick = (item) => {
    setEditingItem(item);
    setShowItemDialog(true);
  };

  const handleSaveItem = async (itemData) => {
    setIsSaving(true);
    await InventoryItem.update(editingItem.id, itemData);
    setShowItemDialog(false);
    setEditingItem(null);
    setIsSaving(false);

    const itemsData = await InventoryItem.list("-updated_date");
    setInventoryItems(itemsData);
  };

  const handleSupplierClick = async (supplierName) => {
    if (!supplierName) return;

    setIsLoadingSupplier(true);
    setShowSupplierDialog(true);
    setSupplierDetails(null);

    try {
      const suppliers = await Supplier.filter({ business_name: supplierName });
      if (suppliers.length > 0) {
        setSupplierDetails(suppliers[0]);
      } else {
        setSupplierDetails(null);
      }
    } catch (error) {
      console.error("Error loading supplier:", error);
      setSupplierDetails(null);
    } finally {
      setIsLoadingSupplier(false);
    }
  };

  const exportToCSV = () => { // Renamed from handleExportCsv
    if (filteredItems.length === 0) return;

    const headers = [
      "Name",
      "SKU",
      "Category",
      "Zone",
      "Location",
      "Current Quantity",
      "Minimum Quantity",
      "Unit",
      "Cost Per Unit",
      "Supplier",
      "Notes"
    ];

    const rows = filteredItems.map((item) => {
      const itemZone = zones.find(z => z.name === item.zone);
      return [
        item.name,
        item.sku || "",
        item.category || "",
        item.zone || "",
        itemZone?.location || "",
        item.quantity,
        item.min_quantity,
        item.unit || "",
        item.cost_per_unit || 0,
        item.supplier || "",
        item.notes || ""
      ];
    });

    const csvContent =
      headers.join(",") + "\n" + rows.map((e) => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", "low_stock_report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getUniqueSuppliers = () => {
    const suppliers = new Set();
    inventoryItems.forEach(item => {
      if (item.supplier) {
        suppliers.add(item.supplier);
      }
    });
    return Array.from(suppliers).sort();
  };

  const totalLowStockItems = filteredItems.reduce(
    (sum, item) => sum + Math.max(0, item.min_quantity - item.quantity),
    0
  );
  const totalValueAtRisk = filteredItems.reduce(
    (sum, item) =>
      sum + Math.max(0, item.min_quantity - item.quantity) * (item.cost_per_unit || 0),
    0
  );

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-amber-600 mb-2">Low Stock Alert Report</h1>
            <p className="text-gray-600">Items requiring immediate attention</p>
          </div>
          {canExport && (
            <Button
              onClick={exportToCSV}
              className="bg-amber-500 hover:bg-amber-600 text-white shadow-md"
            >
              <Download className="w-5 h-5 mr-2" />
              Export CSV
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Low Stock Items"
            value={filteredItems.length}
            icon={AlertTriangle}
            bgColor="bg-amber-500"
          />
          <StatCard
            title="Units Short"
            value={totalLowStockItems}
            icon={Package}
            bgColor="bg-red-500"
          />
          <StatCard
            title="Value at Risk"
            value={`$${totalValueAtRisk.toFixed(2)}`}
            icon={DollarSign}
            bgColor="bg-purple-500"
          />
          <StatCard
            title="Categories Affected"
            value={new Set(filteredItems.map((item) => item.category).filter(Boolean)).size}
            icon={Tag}
            bgColor="bg-blue-500"
          />
        </div>

        <Card className="border-none shadow-md mb-8">
          <CardHeader className="border-b border-gray-100 p-6">
            <CardTitle className="text-xl font-bold">Filters</CardTitle>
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
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-full md:w-48 border-gray-300">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.name}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedSupplier} onValueChange={setSelectedSupplier}>
                <SelectTrigger className="w-full md:w-48 border-gray-300">
                  <SelectValue placeholder="All Suppliers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Suppliers</SelectItem>
                  {getUniqueSuppliers().map((supplier) => (
                    <SelectItem key={supplier} value={supplier}>
                      {supplier}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger className="w-full md:w-48 border-gray-300">
                  <SelectValue placeholder="All Locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.name}>
                      {loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {isLoading ? (
            <div className="text-center py-12">
              <p className="text-gray-500">Loading...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <Card className="border-none shadow-md">
              <CardContent className="p-6">
                <div className="text-center py-12">
                  <AlertTriangle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No low stock items found</p>
                  <p className="text-sm text-gray-400 mt-1">All items are above minimum stock level</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            groupItemsBySupplier().map(([supplierName, items]) => {
              const stats = getSupplierStats(items);

              return (
                <Card key={supplierName} className="border-none shadow-md">
                  <CardHeader className="border-b border-gray-100 p-6">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-blue-100 rounded-xl">
                          <Building className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                          <h3
                            className={`text-xl font-bold ${supplierName !== "No Supplier Assigned" ? "text-blue-600 hover:text-blue-800 cursor-pointer hover:underline" : "text-gray-700"}`}
                            onClick={() => supplierName !== "No Supplier Assigned" && handleSupplierClick(supplierName)}
                          >
                            {supplierName}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {stats.totalItems} item{stats.totalItems !== 1 ? 's' : ''} · {stats.totalShortage} units short · ${stats.totalValue.toFixed(2)} value
                          </p>
                        </div>
                      </div>
                      {supplierName !== "No Supplier Assigned" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleSupplierClick(supplierName)}
                          className="border-blue-300 text-blue-700 hover:bg-blue-50"
                        >
                          <User className="w-4 h-4 mr-2" />
                          Contact Info
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-gray-50">
                            <TableHead>Item</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Zone</TableHead>
                            <TableHead>Location</TableHead>
                            <TableHead>Current</TableHead>
                            <TableHead>Minimum</TableHead>
                            <TableHead>Shortage</TableHead>
                            <TableHead>Unit</TableHead>
                            <TableHead>Cost/Unit</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {items.map((item) => {
                            const itemZone = zones.find(z => z.name === item.zone);
                            return (
                              <TableRow key={item.id} className="hover:bg-gray-50">
                                <TableCell>
                                  <div
                                    className="cursor-pointer hover:text-blue-600 transition-colors"
                                    onClick={() => handleItemClick(item)}
                                  >
                                    <p className="font-medium text-gray-900 hover:underline">{item.name}</p>
                                    {item.sku && (
                                      <p className="text-sm text-gray-500">SKU: {item.sku}</p>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  {item.category && (
                                    <Badge variant="outline" className="flex items-center gap-1 w-fit">
                                      <Tag className="w-3 h-3" />
                                      {item.category}
                                    </Badge>
                                  )}
                                </TableCell>
                                <TableCell>
                                  {item.zone && (
                                    <Badge variant="outline" className="flex items-center gap-1 w-fit">
                                      <Layers className="w-3 h-3" />
                                      {item.zone}
                                    </Badge>
                                  )}
                                </TableCell>
                                <TableCell>
                                  {itemZone?.location && (
                                    <Badge variant="outline" className="flex items-center gap-1 w-fit">
                                      <MapPin className="w-3 h-3" />
                                      {itemZone.location}
                                    </Badge>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <span className="font-semibold text-red-600">{item.quantity}</span>
                                </TableCell>
                                <TableCell>
                                  <span className="text-gray-700">{item.min_quantity}</span>
                                </TableCell>
                                <TableCell>
                                  <Badge className="bg-amber-100 text-amber-800 border-amber-200">
                                    {Math.max(0, item.min_quantity - item.quantity)}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <span className="text-gray-600">{item.unit}</span>
                                </TableCell>
                                <TableCell>
                                  <span className="text-gray-700">${(item.cost_per_unit || 0).toFixed(2)}</span>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Item Edit Dialog */}
        <Dialog open={showItemDialog} onOpenChange={setShowItemDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Item Details</DialogTitle>
            </DialogHeader>
            {editingItem && (
              <ItemForm
                item={editingItem}
                onSave={handleSaveItem}
                onCancel={() => {
                  setShowItemDialog(false);
                  setEditingItem(null);
                }}
                isSaving={isSaving}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Supplier Details Dialog */}
        <Dialog open={showSupplierDialog} onOpenChange={setShowSupplierDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Building className="w-5 h-5 text-blue-600" />
                Supplier Details
              </DialogTitle>
            </DialogHeader>

            {isLoadingSupplier ? (
              <div className="py-8 text-center">
                <p className="text-gray-500">Loading supplier details...</p>
              </div>
            ) : supplierDetails ? (
              <div className="space-y-4 py-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-1">
                    {supplierDetails.business_name}
                  </h3>
                </div>

                {supplierDetails.sales_rep_name && (
                  <div className="flex items-start gap-3 p-3 bg-purple-50 rounded-lg">
                    <User className="w-5 h-5 text-purple-600 mt-0.5" />
                    <div>
                      <p className="text-xs text-purple-600 font-medium">Sales Representative</p>
                      <p className="text-sm font-semibold text-gray-900">{supplierDetails.sales_rep_name}</p>
                    </div>
                  </div>
                )}

                {supplierDetails.sales_rep_phone && (
                  <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
                    <Phone className="w-5 h-5 text-green-600 mt-0.5" />
                    <div>
                      <p className="text-xs text-green-600 font-medium">Phone</p>
                      <a
                        href={`tel:${supplierDetails.sales_rep_phone}`}
                        className="text-sm font-semibold text-gray-900 hover:text-green-600"
                      >
                        {supplierDetails.sales_rep_phone}
                      </a>
                    </div>
                  </div>
                )}

                {supplierDetails.sales_rep_email && (
                  <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                    <Mail className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-blue-600 font-medium">Email</p>
                      <a
                        href={`mailto:${supplierDetails.sales_rep_email}`}
                        className="text-sm font-semibold text-gray-900 hover:text-blue-600 break-words"
                      >
                        {supplierDetails.sales_rep_email}
                      </a>
                    </div>
                  </div>
                )}

                {supplierDetails.address && (
                  <div className="flex items-start gap-3 p-3 bg-indigo-50 rounded-lg">
                    <LocationIcon className="w-5 h-5 text-indigo-600 mt-0.5" />
                    <div>
                      <p className="text-xs text-indigo-600 font-medium">Address</p>
                      <p className="text-sm text-gray-700">{supplierDetails.address}</p>
                    </div>
                  </div>
                )}

                {supplierDetails.notes && (
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 font-medium mb-1">Notes</p>
                    <p className="text-sm text-gray-700">{supplierDetails.notes}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-8 text-center">
                <AlertTriangle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">Supplier details not found</p>
                <p className="text-sm text-gray-400 mt-1">
                  This supplier may not be in the system yet
                </p>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
