
import React, { useState, useEffect } from "react";
import { Zone } from "@/api/entities";
import { Location } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Layers, Pencil, Trash2, Save, X, Package, AlertTriangle, MapPin, Filter } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function ZoneManagement({ currentUser }) {
  const [zones, setZones] = useState([]);
  const [filteredZones, setFilteredZones] = useState([]); // New state for filtered zones
  const [locations, setLocations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingZone, setEditingZone] = useState(null);
  const [locationFilter, setLocationFilter] = useState("all"); // New state for location filter
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    capacity: 0,
    location: ""
  });

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();
  const isAdmin = accessLevel === 'admin';
  const isManager = accessLevel === 'manager';
  const canEdit = isAdmin || isManager;

  useEffect(() => {
    loadZonesAndLocations();
  }, []);

  // New useEffect to apply filter whenever zones or locationFilter changes
  useEffect(() => {
    let filtered = zones;
    
    if (locationFilter !== "all") {
      filtered = filtered.filter(zone => zone.location === locationFilter);
    }
    
    setFilteredZones(filtered);
  }, [zones, locationFilter]); // Dependencies are correctly listed

  const loadZonesAndLocations = async () => {
    setIsLoading(true);
    const [zonesData, locationsData] = await Promise.all([
      Zone.list("-created_date"),
      Location.list()
    ]);
    
    // Sort zones by location, then by name
    const sortedZones = zonesData.sort((a, b) => {
      const locationA = (a.location || '').toLowerCase();
      const locationB = (b.location || '').toLowerCase();
      
      if (locationA !== locationB) {
        return locationA.localeCompare(locationB);
      }
      
      return (a.name || '').toLowerCase().localeCompare((b.name || '').toLowerCase());
    });
    
    setZones(sortedZones);
    setLocations(locationsData);
    setIsLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!canEdit) {
      alert("Only administrators and managers can add or edit zones.");
      return;
    }

    if (editingZone) {
      await Zone.update(editingZone.id, formData);
    } else {
      await Zone.create(formData);
    }
    setShowForm(false);
    setEditingZone(null);
    setFormData({ name: "", description: "", capacity: 0, location: "" });
    loadZonesAndLocations();
  };

  const handleEdit = (zone) => {
    if (!canEdit) {
      alert("Only administrators and managers can edit zones.");
      return;
    }
    setEditingZone(zone);
    setFormData(zone);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!canEdit) {
      alert("Only administrators and managers can delete zones.");
      return;
    }
    if (confirm("Are you sure you want to delete this zone?")) {
      await Zone.delete(id);
      loadZonesAndLocations();
    }
  };

  if (!canEdit && accessLevel !== 'user') {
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
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <Link to="/" className="text-sm text-gray-500 hover:text-green-700 flex items-center mb-1">
              Home
            </Link>
            <h1 className="text-3xl md:text-4xl font-bold text-green-700 mb-2">Zone Management</h1>
            <p className="text-gray-600">
              {filteredZones.length} zone{filteredZones.length !== 1 ? 's' : ''}
              {locationFilter !== "all" && ` in ${locationFilter}`}
            </p>
          </div>
          {canEdit && (
            <Button
              onClick={() => {
                setEditingZone(null);
                setFormData({ name: "", description: "", capacity: 0, location: "" });
                setShowForm(!showForm);
              }}
              className="bg-amber-500 hover:bg-amber-600 text-white shadow-md"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Zone
            </Button>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-400" />
            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger className="w-full md:w-64 border-gray-300">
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

        <AnimatePresence>
          {showForm && canEdit && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-8"
            >
              <Card className="border-none shadow-xl">
                <CardHeader className="border-b border-gray-100">
                  <CardTitle className="text-xl font-bold text-gray-900">
                    {editingZone ? 'Edit Zone' : 'New Zone'}
                  </CardTitle>
                </CardHeader>
                <form onSubmit={handleSubmit}>
                  <CardContent className="p-6 space-y-5">
                    <div className="grid md:grid-cols-2 gap-5">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Zone Name *
                        </label>
                        <Input
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g., Zone A, Storage Room 1"
                          required
                          className="border-gray-300"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Parent Location (Building) *
                        </label>
                        <Select
                          value={formData.location}
                          onValueChange={(value) => setFormData({ ...formData, location: value })}
                          required
                        >
                          <SelectTrigger className="border-gray-300">
                            <SelectValue placeholder="Select a location" />
                          </SelectTrigger>
                          <SelectContent>
                            {locations.map((loc) => (
                              <SelectItem key={loc.id} value={loc.name}>
                                {loc.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-gray-500">
                          Which building/site does this zone belong to?
                        </p>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Capacity (per item type)
                        </label>
                        <Input
                          type="number"
                          min="0"
                          value={formData.capacity}
                          onChange={(e) => setFormData({ ...formData, capacity: parseFloat(e.target.value) || 0 })}
                          placeholder="Maximum items"
                          className="border-gray-300"
                        />
                        <p className="text-xs text-gray-500">
                          Maximum quantity allowed for each item type in this zone
                        </p>
                      </div>

                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-medium text-gray-700">
                          Description
                        </label>
                        <Textarea
                          value={formData.description}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          placeholder="Additional details about this zone..."
                          className="h-24 border-gray-300"
                        />
                      </div>
                    </div>
                  </CardContent>
                  <div className="border-t border-gray-100 p-6 flex justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowForm(false);
                        setEditingZone(null);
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
                      Save Zone
                    </Button>
                  </div>
                </form>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {/* Iterate over filteredZones instead of zones */}
            {filteredZones.map((zone) => (
              <motion.div
                key={zone.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
              >
                <Link to={createPageUrl("Inventory") + "?zone=" + encodeURIComponent(zone.name)}>
                  <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3 flex-1">
                          <div className="p-3 bg-indigo-100 rounded-xl">
                            <Layers className="w-6 h-6 text-indigo-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-lg text-gray-900 truncate">{zone.name}</h3>
                            {zone.capacity > 0 && (
                              <Badge variant="outline" className="mt-1">
                                Max: {zone.capacity} per item
                              </Badge>
                            )}
                          </div>
                        </div>
                        {canEdit && (
                          <div className="flex gap-2 ml-2" onClick={(e) => e.preventDefault()}>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.preventDefault();
                                handleEdit(zone);
                              }}
                              className="text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.preventDefault();
                                handleDelete(zone.id);
                              }}
                              className="text-gray-400 hover:text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                      
                      {zone.description && (
                        <p className="text-gray-600 text-sm mb-4">{zone.description}</p>
                      )}

                      {zone.location && (
                        <div className="flex items-center gap-2 text-sm text-gray-500 bg-blue-50 rounded-lg p-3 mb-3">
                          <MapPin className="w-4 h-4 text-blue-600" />
                          <span>Located in: <strong>{zone.location}</strong></span>
                        </div>
                      )}

                      {zone.capacity > 0 && (
                        <div className="flex items-center gap-2 text-sm text-gray-500 bg-purple-50 rounded-lg p-3">
                          <Package className="w-4 h-4 text-purple-600" />
                          <span>Max capacity: <strong>{zone.capacity}</strong> units per item type</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredZones.length === 0 && !isLoading && !showForm && (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Layers className="w-10 h-10 text-gray-400" />
            </div>
            <p className="text-gray-500 text-lg mb-2">No zones found</p>
            <p className="text-gray-400 mb-6">
              {locationFilter !== "all" 
                ? `No zones in ${locationFilter}` 
                : "Add your first storage zone"}
            </p>
            {canEdit && (
              <Button
                onClick={() => setShowForm(true)}
                className="bg-amber-500 hover:bg-amber-600 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Zone
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
