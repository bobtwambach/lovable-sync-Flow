
import React, { useState, useEffect } from "react";
import { Location } from "@/api/entities";
import { Zone } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, MapPin, Pencil, Trash2, Save, X, AlertTriangle, Building2, Layers } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Locations({ currentUser }) {
  const [locations, setLocations] = useState([]);
  const [zones, setZones] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingLocation, setEditingLocation] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: ""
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
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    const [locationsData, zonesData] = await Promise.all([
      Location.list("-created_date"),
      Zone.list()
    ]);
    setLocations(locationsData);
    setZones(zonesData);
    setIsLoading(false);
  };

  const getZonesForLocation = (locationName) => {
    return zones.filter(zone => zone.location === locationName);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!canEdit) {
      alert("Only administrators and managers can add or edit locations.");
      return;
    }

    if (editingLocation) {
      await Location.update(editingLocation.id, formData);
    } else {
      await Location.create(formData);
    }
    setShowForm(false);
    setEditingLocation(null);
    setFormData({ name: "", description: "" });
    loadData();
  };

  const handleEdit = (location) => {
    if (!canEdit) {
      alert("Only administrators and managers can edit locations.");
      return;
    }
    setEditingLocation(location);
    setFormData(location);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!canEdit) {
      alert("Only administrators and managers can delete locations.");
      return;
    }
    if (confirm("Are you sure you want to delete this location?")) {
      await Location.delete(id);
      loadData();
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
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-green-700 mb-2">Locations</h1>
          </div>
          {canEdit && (
            <Button
              onClick={() => {
                setEditingLocation(null);
                setFormData({ name: "", description: "" });
                setShowForm(!showForm);
              }}
              className="bg-amber-500 hover:bg-amber-600 text-white shadow-md"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Location
            </Button>
          )}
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
                    {editingLocation ? 'Edit Location' : 'New Location'}
                  </CardTitle>
                </CardHeader>
                <form onSubmit={handleSubmit}>
                  <CardContent className="p-6 space-y-5">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Location Name (Building/Site) *
                      </label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g., Main Warehouse, Workshop, Storage Facility"
                        required
                        className="border-gray-300"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Description
                      </label>
                      <Textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Additional details about this location..."
                        className="h-24 border-gray-300"
                      />
                    </div>
                  </CardContent>
                  <div className="border-t border-gray-100 p-6 flex justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowForm(false);
                        setEditingLocation(null);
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
                      Save Location
                    </Button>
                  </div>
                </form>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {locations.map((location) => {
              const locationZones = getZonesForLocation(location.name);
              return (
                <motion.div
                  key={location.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                >
                  <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3 flex-1">
                          <div className="p-3 bg-blue-100 rounded-xl">
                            <Building2 className="w-6 h-6 text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-lg text-gray-900 truncate">{location.name}</h3>
                            <p className="text-xs text-gray-500 mt-1">Physical Site/Building</p>
                          </div>
                        </div>
                        {canEdit && (
                          <div className="flex gap-2 ml-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(location)}
                              className="text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(location.id)}
                              className="text-gray-400 hover:text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                      
                      {location.description && (
                        <p className="text-gray-600 text-sm mb-4">{location.description}</p>
                      )}

                      {locationZones.length > 0 ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                            <Layers className="w-4 h-4" />
                            <span>Zones in this location:</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {locationZones.map((zone) => (
                              <Link 
                                key={zone.id} 
                                to={createPageUrl("Inventory") + "?zone=" + encodeURIComponent(zone.name)}
                              >
                                <Badge 
                                  variant="outline" 
                                  className="cursor-pointer hover:bg-indigo-50 hover:border-indigo-300 transition-colors"
                                >
                                  {zone.name}
                                  {zone.capacity > 0 && (
                                    <span className="ml-1 text-xs text-gray-500">
                                      (Max: {zone.capacity})
                                    </span>
                                  )}
                                </Badge>
                              </Link>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="bg-gray-50 rounded-lg p-3 text-center">
                          <p className="text-sm text-gray-500">No zones assigned yet</p>
                          {canEdit && (
                            <Link to={createPageUrl("ZoneManagement")}>
                              <Button variant="link" size="sm" className="text-xs mt-1">
                                Add zones
                              </Button>
                            </Link>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {locations.length === 0 && !isLoading && !showForm && (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-10 h-10 text-gray-400" />
            </div>
            <p className="text-gray-500 text-lg mb-2">No locations yet</p>
            <p className="text-gray-400 mb-6">Add your first building or storage facility</p>
            {canEdit && (
              <Button
                onClick={() => setShowForm(true)}
                className="bg-amber-500 hover:bg-amber-600 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Location
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
