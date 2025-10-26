
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X, Save, AlertCircle } from "lucide-react";
import { Category } from "@/api/entities";
import { Location } from "@/api/entities";
import { Zone } from "@/api/entities";

export default function ItemForm({ item, onSave, onCancel, isSaving }) {
  const [formData, setFormData] = useState(item || {
    name: "",
    sku: "",
    category: "",
    quantity: 0,
    min_quantity: 10,
    unit: "pieces",
    item_size: "", // Added item_size field
    location: "",
    zone: "",
    cost_per_unit: 0,
    supplier: "",
    image_url: "",
    notes: ""
  });

  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [zones, setZones] = useState([]);
  const [suppliers, setSuppliers] = useState([]); // Added suppliers state
  const [zoneCapacity, setZoneCapacity] = useState(null);
  const [quantityError, setQuantityError] = useState("");

  useEffect(() => {
    loadData(); // Renamed and modified load function
  }, []);

  useEffect(() => {
    // Update zone capacity when zone changes
    if (formData.zone && zones.length > 0) {
      const selectedZone = zones.find(z => z.name === formData.zone);
      if (selectedZone && selectedZone.capacity > 0) {
        setZoneCapacity(selectedZone.capacity);
        // Validate current quantity against new capacity
        validateQuantity(formData.quantity, selectedZone.capacity);
      } else {
        setZoneCapacity(null);
        setQuantityError("");
      }
    } else {
      setZoneCapacity(null);
      setQuantityError("");
    }
  }, [formData.zone, formData.quantity, zones]);

  const loadData = async () => { // Renamed from loadCategoriesLocationsAndZones
    const [categoriesData, locationsData, zonesData] = await Promise.all([
      Category.list(),
      Location.list(),
      Zone.list()
    ]);
    setCategories(categoriesData);
    setLocations(locationsData);
    setZones(zonesData);

    // Load suppliers
    try {
      const { Supplier } = await import("@/api/entities"); // Dynamic import
      const suppliersData = await Supplier.list();
      setSuppliers(suppliersData);
    } catch (error) {
      console.warn("Could not load suppliers:", error);
      setSuppliers([]);
    }
  };

  const validateQuantity = (quantity, capacity) => {
    if (capacity && quantity > capacity) {
      setQuantityError(`Quantity cannot exceed zone capacity of ${capacity}`);
      return false;
    }
    setQuantityError("");
    return true;
  };

  const handleChange = (field, value) => {
    const newFormData = { ...formData, [field]: value };
    setFormData(newFormData);

    // Validate quantity when it changes
    if (field === 'quantity' && zoneCapacity) {
      validateQuantity(value, zoneCapacity);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Final validation before submit
    if (zoneCapacity && formData.quantity > zoneCapacity) {
      alert(`Cannot save: Quantity (${formData.quantity}) exceeds zone capacity (${zoneCapacity})`);
      return;
    }

    onSave(formData);
  };

  return (
    <Card className="border-none shadow-xl">
      <CardHeader className="border-b border-gray-100">
        <CardTitle className="text-xl font-bold text-gray-900">
          {item ? 'Edit Item' : 'Add New Item'}
        </CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="p-6 space-y-5">
          <div className="grid md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm font-medium text-gray-700">
                Item Name *
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="e.g., Laptop Computer"
                required
                className="border-gray-300"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sku" className="text-sm font-medium text-gray-700">
                SKU Code
              </Label>
              <Input
                id="sku"
                value={formData.sku}
                onChange={(e) => handleChange('sku', e.target.value)}
                placeholder="e.g., LAP-001"
                className="border-gray-300"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category" className="text-sm font-medium text-gray-700">
                Category
              </Label>
              <Select
                value={formData.category}
                onValueChange={(value) => handleChange('category', value)}
              >
                <SelectTrigger className="border-gray-300">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.name}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Added Item Size field */}
            <div className="space-y-2">
              <Label htmlFor="item_size" className="text-sm font-medium text-gray-700">
                Item Size
              </Label>
              <Input
                id="item_size"
                value={formData.item_size}
                onChange={(e) => handleChange('item_size', e.target.value)}
                placeholder="e.g., Small, 10oz, 5L"
                className="border-gray-300"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="zone" className="text-sm font-medium text-gray-700">
                Zone (Storage Area) *
              </Label>
              <Select
                value={formData.zone}
                onValueChange={(value) => handleChange('zone', value)}
                required
              >
                <SelectTrigger className="border-gray-300">
                  <SelectValue placeholder="Select zone" />
                </SelectTrigger>
                <SelectContent>
                  {zones.map((zone) => (
                    <SelectItem key={zone.id} value={zone.name}>
                      {zone.name} {zone.location && `(${zone.location})`} {zone.capacity > 0 && `- Max: ${zone.capacity}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {zoneCapacity && (
                <p className="text-xs text-blue-600">
                  Maximum capacity for this zone: {zoneCapacity} units
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="location" className="text-sm font-medium text-gray-700">
                Specific Location *
              </Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => handleChange('location', e.target.value)}
                placeholder="e.g., Shelf A, Row 3"
                required
                className="border-gray-300"
              />
              <p className="text-xs text-gray-500">
                Exact spot within the zone
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quantity" className="text-sm font-medium text-gray-700">
                Quantity *
              </Label>
              <Input
                id="quantity"
                type="number"
                min="0"
                max={zoneCapacity || undefined}
                value={formData.quantity}
                onChange={(e) => handleChange('quantity', parseFloat(e.target.value) || 0)}
                className={`border-gray-300 ${quantityError ? 'border-red-500' : ''}`}
                required
              />
              {quantityError && (
                <div className="flex items-center gap-2 text-red-600 text-sm">
                  <AlertCircle className="w-4 h-4" />
                  <span>{quantityError}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="min_quantity" className="text-sm font-medium text-gray-700">
                Minimum Stock Level
              </Label>
              <Input
                id="min_quantity"
                type="number"
                min="0"
                value={formData.min_quantity}
                onChange={(e) => handleChange('min_quantity', parseFloat(e.target.value) || 0)}
                className="border-gray-300"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="unit" className="text-sm font-medium text-gray-700">
                Unit
              </Label>
              <Input
                id="unit"
                value={formData.unit}
                onChange={(e) => handleChange('unit', e.target.value)}
                placeholder="e.g., pieces, boxes, kg"
                className="border-gray-300"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cost_per_unit" className="text-sm font-medium text-gray-700">
                Cost Per Unit ($)
              </Label>
              <Input
                id="cost_per_unit"
                type="number"
                min="0"
                step="0.01"
                value={formData.cost_per_unit}
                onChange={(e) => handleChange('cost_per_unit', parseFloat(e.target.value) || 0)}
                className="border-gray-300"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="supplier" className="text-sm font-medium text-gray-700">
                Supplier
              </Label>
              {suppliers.length > 0 ? (
                <Select
                  value={formData.supplier}
                  onValueChange={(value) => handleChange('supplier', value)}
                >
                  <SelectTrigger className="border-gray-300">
                    <SelectValue placeholder="Select supplier" />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.map((supplier) => (
                      <SelectItem key={supplier.id} value={supplier.business_name}>
                        {supplier.business_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id="supplier"
                  value={formData.supplier}
                  onChange={(e) => handleChange('supplier', e.target.value)}
                  placeholder="e.g., Tech Supplies Inc."
                  className="border-gray-300"
                />
              )}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="image_url" className="text-sm font-medium text-gray-700">
                Image URL
              </Label>
              <Input
                id="image_url"
                value={formData.image_url}
                onChange={(e) => handleChange('image_url', e.target.value)}
                placeholder="https://..."
                className="border-gray-300"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="notes" className="text-sm font-medium text-gray-700">
                Notes
              </Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => handleChange('notes', e.target.value)}
                placeholder="Additional information..."
                className="h-24 border-gray-300"
              />
            </div>
          </div>
        </CardContent>

        <CardFooter className="border-t border-gray-100 p-6 flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSaving}
            className="border-gray-300"
          >
            <X className="w-4 h-4 mr-2" />
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving || !!quantityError}
            className="bg-amber-500 hover:bg-amber-600 text-white"
          >
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? 'Saving...' : 'Save Item'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
