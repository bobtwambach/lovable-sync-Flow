import React, { useState, useEffect } from "react";
import { User } from "@/api/entities";
import { Crew } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Users, Shield, AlertTriangle, Mail, Calendar, User as UserIcon, Phone } from "lucide-react";
import { format } from "date-fns";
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
import { Checkbox } from "@/components/ui/checkbox";

const ACCESS_LEVELS = [
  { value: "admin", label: "Administrator", color: "bg-purple-100 text-purple-800 border-purple-200" },
  { value: "manager", label: "Manager", color: "bg-blue-100 text-blue-800 border-blue-200" },
  { value: "user", label: "General User", color: "bg-gray-100 text-gray-800 border-gray-200" }
];

const DIVISIONS = ["Landscape", "Maintenance", "Snow", "Office", "Shop"];

const formatPhoneNumber = (value) => {
  if (!value) return value;
  const phoneNumber = value.replace(/[^\d]/g, '');
  const phoneNumberLength = phoneNumber.length;
  if (phoneNumberLength < 4) return phoneNumber;
  if (phoneNumberLength < 7) {
    return `(${phoneNumber.slice(0, 3)}) ${phoneNumber.slice(3)}`;
  }
  return `(${phoneNumber.slice(0, 3)}) ${phoneNumber.slice(3, 6)}-${phoneNumber.slice(6, 10)}`;
};

export default function UserManagement({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [crews, setCrews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingUser, setEditingUser] = useState(null);
  const [newDisplayName, setNewDisplayName] = useState("");
  const [newAccessLevel, setNewAccessLevel] = useState("");
  const [newCrewId, setNewCrewId] = useState("");
  const [newPhoneNumber, setNewPhoneNumber] = useState("");
  const [newDivisions, setNewDivisions] = useState([]);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();
  const canEdit = accessLevel === 'admin' || accessLevel === 'manager';

  useEffect(() => {
    if (accessLevel === 'admin' || accessLevel === 'manager') {
      loadData();
    }
  }, [accessLevel]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [usersData, crewsData] = await Promise.all([
        User.list("-created_date"),
        Crew.list()
      ]);
      setUsers(usersData);
      setCrews(crewsData);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditClick = (user) => {
    setEditingUser(user);
    setNewDisplayName(user.display_name || "");
    setNewAccessLevel(user.access_level || user.role || 'user');
    setNewCrewId(user.crew_id || "none");
    setNewPhoneNumber(user.phone_number || "");
    setNewDivisions(user.divisions || []);
    setShowEditDialog(true);
  };

  const handleSaveChanges = async () => {
    if (!editingUser) return;
    if (!canEdit) {
      alert("Only administrators and managers can edit user information.");
      return;
    }

    setIsSaving(true);
    try {
      const updateData = {
        display_name: newDisplayName || null,
        access_level: newAccessLevel,
        phone_number: newPhoneNumber || null,
        divisions: newDivisions
      };
      
      if (newCrewId === "none") {
        updateData.crew_id = null;
      } else {
        updateData.crew_id = newCrewId;
      }

      await User.update(editingUser.id, updateData);
      
      setShowEditDialog(false);
      setEditingUser(null);
      await loadData();
    } catch (error) {
      console.error("Error updating user:", error);
      alert("Failed to update user. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleDivision = (division) => {
    setNewDivisions(prev => {
      if (prev.includes(division)) {
        return prev.filter(d => d !== division);
      } else {
        return [...prev, division];
      }
    });
  };

  const getAccessLevelBadge = (user) => {
    const level = user.access_level || user.role || 'user';
    const config = ACCESS_LEVELS.find(al => al.value === level) || ACCESS_LEVELS[2];
    return (
      <Badge className={`${config.color} border font-medium`}>
        {config.label}
      </Badge>
    );
  };

  const getCrewName = (crewId) => {
    if (!crewId) return "No Crew";
    const crew = crews.find(c => c.id === crewId);
    return crew?.name || "Unknown Crew";
  };

  const getUserDisplayName = (user) => {
    return user?.display_name || user?.full_name || 'Unknown';
  };

  if (accessLevel !== 'admin' && accessLevel !== 'manager') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <p className="text-gray-700 text-lg font-semibold mb-2">Access Denied</p>
          <p className="text-gray-500">You do not have permission to manage users.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 bg-purple-100 rounded-xl">
              <Users className="w-6 h-6 text-purple-600" />
            </div>
            <h1 className="text-green-700 font-bold md:text-4xl">User Management</h1>
          </div>
          <p className="text-gray-600">Manage user access levels and crew assignments</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="border-none shadow-md">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Total Users</p>
                  <p className="text-2xl font-bold text-gray-900">{users.length}</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-xl">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Administrators</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {users.filter(u => (u.access_level || u.role) === 'admin').length}
                  </p>
                </div>
                <div className="p-3 bg-purple-100 rounded-xl">
                  <Shield className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Managers</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {users.filter(u => (u.access_level || u.role) === 'manager').length}
                  </p>
                </div>
                <div className="p-3 bg-blue-100 rounded-xl">
                  <Shield className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="border-none shadow-md">
          <CardHeader className="border-b border-gray-100 p-6">
            <CardTitle className="text-xl font-bold">All Users</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {isLoading ? (
              <div className="text-center py-12">
                <p className="text-gray-500">Loading users...</p>
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No users found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead>User</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Division(s)</TableHead>
                      <TableHead>Access Level</TableHead>
                      <TableHead>Crew</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map(user => (
                      <TableRow key={user.id} className="hover:bg-gray-50">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                              <span className="text-gray-600 font-semibold">
                                {getUserDisplayName(user).charAt(0) || 'U'}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{getUserDisplayName(user)}</p>
                              {user.id === currentUser?.id && (
                                <Badge variant="outline" className="text-xs">You</Badge>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Mail className="w-3 h-3 text-gray-400" />
                              {user.email}
                            </div>
                            {user.phone_number && (
                              <div className="flex items-center gap-2 text-sm text-gray-600">
                                <Phone className="w-3 h-3 text-gray-400" />
                                {formatPhoneNumber(user.phone_number)}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {user.divisions && user.divisions.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {user.divisions.map(div => (
                                <Badge key={div} variant="outline" className="text-xs">
                                  {div}
                                </Badge>
                              ))}
                            </div>
                          ) : (
                            <span className="text-gray-400 text-sm">Not set</span>
                          )}
                        </TableCell>
                        <TableCell>{getAccessLevelBadge(user)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <UserIcon className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-700">{getCrewName(user.crew_id)}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-sm text-gray-500">
                            <Calendar className="w-4 h-4" />
                            {user.created_date ? format(new Date(user.created_date), "MMM d, yyyy") : "N/A"}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditClick(user)}
                            className="border-gray-300"
                          >
                            Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit User Settings</DialogTitle>
              <DialogDescription>
                Update access level and crew assignment for {getUserDisplayName(editingUser)}
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center border-2 border-gray-200">
                  <span className="text-gray-700 font-semibold text-lg">
                    {getUserDisplayName(editingUser).charAt(0) || 'U'}
                  </span>
                </div>
                <div>
                  <p className="font-medium text-gray-900">{getUserDisplayName(editingUser)}</p>
                  <p className="text-sm text-gray-500">{editingUser?.email}</p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Display Name</label>
                <Input
                  type="text"
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  placeholder={editingUser?.full_name || "Enter display name"}
                  className="border-gray-300"
                />
                <p className="text-xs text-gray-500">
                  This name will be displayed throughout the app. Leave blank to use default name.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Phone Number</label>
                <Input
                  type="tel"
                  value={newPhoneNumber}
                  onChange={(e) => setNewPhoneNumber(e.target.value)}
                  onBlur={(e) => setNewPhoneNumber(formatPhoneNumber(e.target.value))}
                  placeholder="(555) 123-4567"
                  className="border-gray-300"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700 mb-3 block">
                  Division(s)
                </label>
                <p className="text-xs text-gray-500 mb-3">
                  Select which divisions this user belongs to
                </p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
                  {DIVISIONS.map(division => (
                    <div key={division} className="flex items-center space-x-2">
                      <Checkbox
                        id={`division-${division}`}
                        checked={newDivisions.includes(division)}
                        onCheckedChange={() => toggleDivision(division)}
                      />
                      <label htmlFor={`division-${division}`} className="text-sm text-gray-700 cursor-pointer">
                        {division}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Access Level</label>
                <Select value={newAccessLevel} onValueChange={setNewAccessLevel}>
                  <SelectTrigger className="border-gray-300">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACCESS_LEVELS.map(level => (
                      <SelectItem key={level.value} value={level.value}>
                        <div className="flex items-center gap-2">
                          <Shield className="w-4 h-4" />
                          {level.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Crew Assignment</label>
                <Select value={newCrewId} onValueChange={setNewCrewId}>
                  <SelectTrigger className="border-gray-300">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      <div className="flex items-center gap-2">
                        <UserIcon className="w-4 h-4" />
                        No Crew
                      </div>
                    </SelectItem>
                    {crews.map(crew => (
                      <SelectItem key={crew.id} value={crew.id}>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          {crew.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  <strong>Access Level Descriptions:</strong>
                </p>
                <ul className="mt-2 space-y-1 text-sm text-blue-700">
                  <li>• <strong>Administrator:</strong> Full access to all features and settings</li>
                  <li>• <strong>Manager:</strong> Can manage inventory, jobs, and reports</li>
                  <li>• <strong>General User:</strong> Can view and consume inventory for jobs</li>
                </ul>
              </div>
            </div>
            
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowEditDialog(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveChanges}
                disabled={isSaving}
                className="bg-amber-500 hover:bg-amber-600 text-white"
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}