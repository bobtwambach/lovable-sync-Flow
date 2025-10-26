
import React, { useState, useEffect } from "react";
import { Crew } from "@/api/entities";
import { User } from "@/api/entities"; // Restored User import for main functionality
// The TeamMemberProfile import is removed as we are reverting to User-based functionality.
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Users, Pencil, Trash2, Save, X, AlertTriangle, User as UserIcon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

export default function CrewManagement({ currentUser }) {
  const [crews, setCrews] = useState([]);
  const [users, setUsers] = useState([]); // Reverted to using 'users' state
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCrew, setEditingCrew] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    color: "blue"
  });

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();
  const canEdit = accessLevel === 'admin' || accessLevel === 'manager';

  useEffect(() => {
    // Only load data if the user has editing permissions.
    // If a non-editable user is somehow allowed to reach this component,
    // and they shouldn't see anything, set loading to false to prevent a stuck state.
    if (canEdit) {
      loadData();
    } else {
      setIsLoading(false);
    }
  }, [canEdit]); // Dependency array includes canEdit

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Load both Crews and Users data
      const [crewsData, usersData] = await Promise.all([
        Crew.list("-created_date"), // Retained original sort order for Crew.list
        User.list() // Load User data
      ]);
      setCrews(crewsData);
      setUsers(usersData); // Set users state
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!canEdit) {
      alert("Only administrators and managers can add or edit crews.");
      return;
    }

    if (editingCrew) {
      await Crew.update(editingCrew.id, formData);
    } else {
      await Crew.create(formData);
    }
    setShowForm(false);
    setEditingCrew(null);
    setFormData({ name: "", description: "", color: "blue" });
    loadData();
  };

  const handleEdit = (crew) => {
    if (!canEdit) {
      alert("Only administrators and managers can edit crews.");
      return;
    }
    setEditingCrew(crew);
    setFormData({ ...crew, color: crew.color || "blue" });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!canEdit) {
      alert("Only administrators and managers can delete crews.");
      return;
    }
    
    // Filter against users instead of teamMemberProfiles
    const crewMembersCount = users.filter(user => user.crew_id === id).length;
    if (crewMembersCount > 0) {
      alert(`Cannot delete this crew. It has ${crewMembersCount} assigned member(s). Please reassign them first.`);
      return;
    }
    
    if (confirm("Are you sure you want to delete this crew?")) {
      await Crew.delete(id);
      loadData();
    }
  };

  // Get crew members as a display string
  const getCrewMembers = (crewId) => {
    const members = users.filter(u => u.crew_id === crewId); // Filter from 'users'
    // Use display_name or fallback to email for user identification
    return members.length > 0 ? members.map(u => u.display_name || u.email).join(", ") : "No members";
  };

  // Helper to get actual member count for badge
  const getCrewMemberCount = (crewId) => {
    return users.filter(user => user.crew_id === crewId).length; // Filter from 'users'
  };

  const colorOptions = [
    { value: "blue", label: "Blue", class: "bg-blue-500" },
    { value: "green", label: "Green", class: "bg-green-500" },
    { value: "purple", label: "Purple", class: "bg-purple-500" },
    { value: "orange", label: "Orange", class: "bg-orange-500" },
    { value: "pink", label: "Pink", class: "bg-pink-500" },
    { value: "indigo", label: "Indigo", class: "bg-indigo-500" },
    { value: "red", label: "Red", class: "bg-red-500" },
    { value: "yellow", label: "Yellow", class: "bg-yellow-500" },
    { value: "teal", label: "Teal", class: "bg-teal-500" },
    { value: "cyan", label: "Cyan", class: "bg-cyan-500" }
  ];

  if (!canEdit && accessLevel !== 'user') { // Access check for non-editable, non-user roles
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

  // If loading and canEdit, show loading indicator or nothing.
  // If loading for a 'user' role (who can view but not edit), the component will render.
  if (isLoading && canEdit) { // Only show loading if an editable user, otherwise empty if not allowed to view
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-gray-500">Loading crews...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-green-700 mb-2">Crew Management</h1>
            <p className="text-gray-600">Manage work crews and team assignments</p>
          </div>
          {canEdit && (
            <Button
              onClick={() => {
                setEditingCrew(null);
                setFormData({ name: "", description: "", color: "blue" });
                setShowForm(!showForm);
              }}
              className="bg-amber-500 hover:bg-amber-600 text-white shadow-md"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Crew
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
                    {editingCrew ? 'Edit Crew' : 'New Crew'}
                  </CardTitle>
                </CardHeader>
                <form onSubmit={handleSubmit}>
                  <CardContent className="p-6 space-y-5">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Crew Name *
                      </label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g., Crew A, Landscaping Team 1"
                        required
                        className="border-gray-300"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Schedule Color *
                      </label>
                      <Select
                        value={formData.color}
                        onValueChange={(value) => setFormData({ ...formData, color: value })}
                      >
                        <SelectTrigger className="border-gray-300">
                          <SelectValue placeholder="Select a color" />
                        </SelectTrigger>
                        <SelectContent>
                          {colorOptions.map((color) => (
                            <SelectItem key={color.value} value={color.value}>
                              <div className="flex items-center gap-2">
                                <div className={`w-4 h-4 rounded ${color.class}`} />
                                {color.label}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Description
                      </label>
                      <Textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Details about this crew..."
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
                        setEditingCrew(null);
                        setFormData({ name: "", description: "", color: "blue" }); // Reset form data on cancel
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
                      Save Crew
                    </Button>
                  </div>
                </form>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {crews.map((crew) => {
              const membersDisplayString = getCrewMembers(crew.id); // Updated function call
              const memberCount = getCrewMemberCount(crew.id); // Get actual count
              const colorClass = colorOptions.find(c => c.value === (crew.color || 'blue'))?.class || 'bg-blue-500';
              
              return (
                <motion.div
                  key={crew.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                >
                  <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3 flex-1">
                          <div className={`p-3 ${colorClass} bg-opacity-10 rounded-xl relative`}>
                            <Users className={`w-6 h-6 ${colorClass.replace('bg-', 'text-')}`} />
                            <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${colorClass}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-lg text-gray-900 truncate">{crew.name}</h3>
                            <Badge variant="outline" className="mt-1">
                              {memberCount} member{memberCount !== 1 ? 's' : ''} {/* Use memberCount for badge */}
                            </Badge>
                          </div>
                        </div>
                        {canEdit && (
                          <div className="flex gap-2 ml-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(crew)}
                              className="text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(crew.id)}
                              className="text-gray-400 hover:text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                      
                      {crew.description && (
                        <p className="text-gray-600 text-sm mb-4">{crew.description}</p>
                      )}

                      {memberCount > 0 && ( // Use memberCount here
                        <div className="bg-gray-50 rounded-lg p-3 space-y-2">
                          <p className="text-xs font-medium text-gray-500 uppercase">Team Members</p>
                          <div className="space-y-1">
                            {/* Display the formatted string directly */}
                            <div className="flex items-center gap-2 text-sm">
                              <UserIcon className="w-4 h-4 text-gray-400" />
                              <span className="text-gray-700">{membersDisplayString}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {crews.length === 0 && !isLoading && !showForm && (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-10 h-10 text-gray-400" />
            </div>
            <p className="text-gray-500 text-lg mb-2">No crews found</p>
            <p className="text-gray-400 mb-6">Create your first crew to organize your teams</p>
            {canEdit && (
              <Button
                onClick={() => setShowForm(true)}
                className="bg-amber-500 hover:bg-amber-600 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Crew
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
