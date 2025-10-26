
import React, { useState, useEffect } from "react";
import { Supplier } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Building, Pencil, Trash2, Save, X, Phone, Mail, User, MapPin, Search, AlertTriangle, Filter } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const CATEGORY_COLORS = {
  Landscape: "bg-green-100 text-green-800 border-green-200",
  Maintenance: "bg-blue-100 text-blue-800 border-blue-200",
  Snow: "bg-cyan-100 text-cyan-800 border-cyan-200",
  Equipment: "bg-orange-100 text-orange-800 border-orange-200"
};

export default function Suppliers({ currentUser }) {
  const [suppliers, setSuppliers] = useState([]);
  const [filteredSuppliers, setFilteredSuppliers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [formData, setFormData] = useState({
    business_name: "",
    category: "Landscape",
    sales_rep_name: "",
    sales_rep_phone: "",
    sales_rep_email: "",
    address: "",
    notes: ""
  });

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();
  const canEdit = accessLevel === 'admin' || accessLevel === 'manager';

  useEffect(() => {
    loadSuppliers();
  }, []);

  useEffect(() => {
    let filtered = suppliers;

    if (searchTerm) {
      filtered = filtered.filter((supplier) =>
        supplier.business_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        supplier.sales_rep_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        supplier.sales_rep_email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter((supplier) => supplier.category === categoryFilter);
    }

    setFilteredSuppliers(filtered);
  }, [suppliers, searchTerm, categoryFilter]);

  const loadSuppliers = async () => {
    setIsLoading(true);
    const data = await Supplier.list("-created_date");
    setSuppliers(data);
    setIsLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!canEdit) {
      alert("Only administrators and managers can add or edit suppliers.");
      return;
    }

    if (editingSupplier) {
      await Supplier.update(editingSupplier.id, formData);
    } else {
      await Supplier.create(formData);
    }
    setShowForm(false);
    setEditingSupplier(null);
    setFormData({
      business_name: "",
      category: "Landscape",
      sales_rep_name: "",
      sales_rep_phone: "",
      sales_rep_email: "",
      address: "",
      notes: ""
    });
    loadSuppliers();
  };

  const handleEdit = (supplier) => {
    if (!canEdit) {
      alert("Only administrators and managers can edit suppliers.");
      return;
    }
    setEditingSupplier(supplier);
    setFormData({
      business_name: supplier.business_name || "",
      category: supplier.category || "Landscape",
      sales_rep_name: supplier.sales_rep_name || "",
      sales_rep_phone: supplier.sales_rep_phone || "",
      sales_rep_email: supplier.sales_rep_email || "",
      address: supplier.address || "",
      notes: supplier.notes || ""
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!canEdit) {
      alert("Only administrators and managers can delete suppliers.");
      return;
    }
    if (confirm("Are you sure you want to delete this supplier?")) {
      await Supplier.delete(id);
      loadSuppliers();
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
        <div className="mb-4 text-sm text-gray-500">
          <a href="/" className="hover:underline">Home</a> &gt; Suppliers
        </div>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-green-700 mb-2">Suppliers</h1>
            <p className="text-gray-600">Manage supplier contacts and information</p>
          </div>
          {canEdit && (
            <Button
              onClick={() => {
                setEditingSupplier(null);
                setFormData({
                  business_name: "",
                  category: "Landscape",
                  sales_rep_name: "",
                  sales_rep_phone: "",
                  sales_rep_email: "",
                  address: "",
                  notes: ""
                });
                setShowForm(!showForm);
              }}
              className="bg-amber-500 hover:bg-amber-600 text-white shadow-md"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Supplier
            </Button>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                placeholder="Search by business name, sales rep, or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-gray-300"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-gray-400" />
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-48 border-gray-300">
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="Landscape">Landscape</SelectItem>
                  <SelectItem value="Maintenance">Maintenance</SelectItem>
                  <SelectItem value="Snow">Snow</SelectItem>
                  <SelectItem value="Equipment">Equipment</SelectItem>
                </SelectContent>
              </Select>
            </div>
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
                    {editingSupplier ? 'Edit Supplier' : 'New Supplier'}
                  </CardTitle>
                </CardHeader>
                <form onSubmit={handleSubmit}>
                  <CardContent className="p-6 space-y-5">
                    <div className="grid md:grid-cols-2 gap-5">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Business Name *
                        </label>
                        <Input
                          value={formData.business_name}
                          onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
                          placeholder="Company name"
                          required
                          className="border-gray-300"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Category *
                        </label>
                        <Select
                          value={formData.category}
                          onValueChange={(value) => setFormData({ ...formData, category: value })}
                        >
                          <SelectTrigger className="border-gray-300">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Landscape">Landscape</SelectItem>
                            <SelectItem value="Maintenance">Maintenance</SelectItem>
                            <SelectItem value="Snow">Snow</SelectItem>
                            <SelectItem value="Equipment">Equipment</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Sales Representative Name
                        </label>
                        <Input
                          value={formData.sales_rep_name}
                          onChange={(e) => setFormData({ ...formData, sales_rep_name: e.target.value })}
                          placeholder="e.g., John Smith"
                          className="border-gray-300"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Sales Rep Phone
                        </label>
                        <Input
                          type="tel"
                          value={formData.sales_rep_phone}
                          onChange={(e) => setFormData({ ...formData, sales_rep_phone: e.target.value })}
                          placeholder="e.g., (555) 123-4567"
                          className="border-gray-300"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                          Sales Rep Email
                        </label>
                        <Input
                          type="email"
                          value={formData.sales_rep_email}
                          onChange={(e) => setFormData({ ...formData, sales_rep_email: e.target.value })}
                          placeholder="e.g., john@abc.com"
                          className="border-gray-300"
                        />
                      </div>

                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-medium text-gray-700">
                          Address
                        </label>
                        <Input
                          value={formData.address}
                          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                          placeholder="Supplier address"
                          className="border-gray-300"
                        />
                      </div>

                      <div className="space-y-2 md:col-span-2">
                        <label className="text-sm font-medium text-gray-700">
                          Notes
                        </label>
                        <Textarea
                          value={formData.notes}
                          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                          placeholder="Additional information about the supplier..."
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
                        setEditingSupplier(null);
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
                      Save Supplier
                    </Button>
                  </div>
                </form>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <AnimatePresence>
            {filteredSuppliers.map((supplier) => (
              <motion.div
                key={supplier.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
              >
                <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3 flex-1">
                        <div className="p-3 bg-blue-100 rounded-xl">
                          <Building className="w-6 h-6 text-blue-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-lg text-gray-900 truncate">{supplier.business_name}</h3>
                          <Badge className={`${CATEGORY_COLORS[supplier.category || 'Landscape']} border mt-1`}>
                            {supplier.category || 'Landscape'}
                          </Badge>
                        </div>
                      </div>
                      {canEdit && (
                        <div className="flex gap-2 ml-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(supplier)}
                            className="text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(supplier.id)}
                            className="text-gray-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      {supplier.sales_rep_name && (
                        <div className="flex items-center gap-3 text-sm">
                          <div className="p-2 bg-purple-100 rounded-lg">
                            <User className="w-4 h-4 text-purple-600" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Sales Representative</p>
                            <p className="font-medium text-gray-900">{supplier.sales_rep_name}</p>
                          </div>
                        </div>
                      )}

                      {supplier.sales_rep_phone && (
                        <div className="flex items-center gap-3 text-sm">
                          <div className="p-2 bg-green-100 rounded-lg">
                            <Phone className="w-4 h-4 text-green-600" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Phone</p>
                            <a href={`tel:${supplier.sales_rep_phone}`} className="font-medium text-gray-900 hover:text-green-600">
                              {supplier.sales_rep_phone}
                            </a>
                          </div>
                        </div>
                      )}

                      {supplier.sales_rep_email && (
                        <div className="flex items-center gap-3 text-sm">
                          <div className="p-2 bg-amber-100 rounded-lg">
                            <Mail className="w-4 h-4 text-amber-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-gray-500">Email</p>
                            <a href={`mailto:${supplier.sales_rep_email}`} className="font-medium text-gray-900 hover:text-amber-600 truncate block">
                              {supplier.sales_rep_email}
                            </a>
                          </div>
                        </div>
                      )}

                      {supplier.address && (
                        <div className="flex items-center gap-3 text-sm">
                          <div className="p-2 bg-indigo-100 rounded-lg">
                            <MapPin className="w-4 h-4 text-indigo-600" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Address</p>
                            <p className="text-gray-700">{supplier.address}</p>
                          </div>
                        </div>
                      )}

                      {supplier.notes && (
                        <div className="bg-gray-50 rounded-lg p-3 mt-3">
                          <p className="text-xs text-gray-500 mb-1">Notes</p>
                          <p className="text-sm text-gray-700">{supplier.notes}</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredSuppliers.length === 0 && !isLoading && !showForm && (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Building className="w-10 h-10 text-gray-400" />
            </div>
            <p className="text-gray-500 text-lg mb-2">No suppliers found</p>
            <p className="text-gray-400 mb-6">
              {searchTerm || categoryFilter !== "all" ? "Try adjusting your search or filters" : "Add your first supplier to get started"}
            </p>
            {canEdit && !searchTerm && categoryFilter === "all" && (
              <Button
                onClick={() => setShowForm(true)}
                className="bg-amber-500 hover:bg-amber-600 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Supplier
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
