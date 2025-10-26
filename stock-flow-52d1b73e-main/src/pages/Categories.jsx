
import React, { useState, useEffect } from "react";
import { Category } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Tag, Pencil, Trash2, Save, X, AlertTriangle, Home } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom"; // Assuming react-router-dom is used for navigation
import { createPageUrl } from "@/utils";

const COLORS = [
  { name: "Blue", value: "blue", class: "bg-blue-100 text-blue-800 border-blue-200" },
  { name: "Green", value: "green", class: "bg-green-100 text-green-800 border-green-200" },
  { name: "Purple", value: "purple", class: "bg-purple-100 text-purple-800 border-purple-200" },
  { name: "Orange", value: "orange", class: "bg-orange-100 text-orange-800 border-orange-200" },
  { name: "Pink", value: "pink", class: "bg-pink-100 text-pink-800 border-pink-200" },
  { name: "Indigo", value: "indigo", class: "bg-indigo-100 text-indigo-800 border-indigo-200" },
  { name: "Red", value: "red", class: "bg-red-100 text-red-800 border-red-200" },
  { name: "Amber", value: "amber", class: "bg-amber-100 text-amber-800 border-amber-200" }
];


export default function Categories({ currentUser }) {
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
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
  const isAdmin = accessLevel === 'admin';

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    setIsLoading(true);
    try {
      const data = await Category.list("-created_date");
      setCategories(data);
    } catch (error) {
      console.error("Error loading categories:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAdmin) {
      alert("Only administrators can add or edit categories.");
      return;
    }
    setIsSaving(true);
    try {
      if (editingCategory) {
        await Category.update(editingCategory.id, formData);
      } else {
        await Category.create(formData);
      }
      setShowForm(false);
      setEditingCategory(null);
      setFormData({ name: "", description: "", color: "blue" });
      await loadCategories();
    } catch (error) {
      console.error("Error saving category:", error);
      alert("Failed to save category. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (category) => {
    if (!isAdmin) {
      alert("Only administrators can edit categories.");
      return;
    }
    setEditingCategory(category);
    setFormData({
      name: category.name || "",
      description: category.description || "",
      color: category.color || "blue"
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!isAdmin) {
      alert("Only administrators can delete categories.");
      return;
    }
    if (confirm("Are you sure you want to delete this category?")) {
      try {
        await Category.delete(id);
        await loadCategories();
      } catch (error) {
        console.error("Error deleting category:", error);
        alert("Failed to delete category. Please try again.");
      }
    }
  };

  const getColorClass = (color) => {
    return COLORS.find((c) => c.value === color)?.class || COLORS[0].class;
  };

  if (!isAdmin && accessLevel !== 'manager') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <p className="text-gray-700 text-lg font-semibold mb-2">Access Denied</p>
          <p className="text-gray-500">You do not have permission to view this page.</p>
        </div>
      </div>);

  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <Link to={createPageUrl("Home")} className="text-sm text-gray-500 hover:text-gray-700 flex items-center mb-2">
              <Home className="w-4 h-4 mr-1" /> Home
            </Link>
            <h1 className="text-3xl md:text-4xl font-bold text-green-700 mb-2">Categories</h1>
            <p className="text-gray-600">Organize your inventory by categories</p>
          </div>
          {isAdmin &&
            <Button
              onClick={() => {
                setEditingCategory(null);
                setFormData({ name: "", description: "", color: "blue" });
                setShowForm(!showForm);
              }}
              className="bg-amber-500 hover:bg-amber-600 text-white shadow-md">

              <Plus className="w-5 h-5 mr-2" />
              Add Category
            </Button>
          }
        </div>

        <AnimatePresence>
          {showForm && isAdmin &&
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-8">

              <Card className="border-none shadow-xl">
                <CardHeader className="border-b border-gray-100">
                  <CardTitle className="text-xl font-bold text-gray-900">
                    {editingCategory ? 'Edit Category' : 'New Category'}
                  </CardTitle>
                </CardHeader>
                <form onSubmit={handleSubmit}>
                  <CardContent className="p-6 space-y-5">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Category Name *
                      </label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g., Electronics"
                        required
                        className="border-gray-300" />

                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Description
                      </label>
                      <Textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Brief description of this category..."
                        className="h-24 border-gray-300" />

                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Display Color
                      </label>
                      <div className="grid grid-cols-4 gap-3">
                        {COLORS.map((color) =>
                          <button
                            key={color.value}
                            type="button"
                            onClick={() => setFormData({ ...formData, color: color.value })}
                            className={`p-3 rounded-lg border-2 transition-all ${
                              formData.color === color.value ?
                                'border-amber-500 ring-2 ring-amber-200' :
                                'border-gray-200 hover:border-gray-300'}`
                            }>

                            <Badge className={`${color.class} border w-full`}>
                              {color.name}
                            </Badge>
                          </button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                  <div className="border-t border-gray-100 p-6 flex justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowForm(false);
                        setEditingCategory(null);
                      }}
                      className="border-gray-300"
                      disabled={isSaving}>

                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="bg-amber-500 hover:bg-amber-600 text-white"
                      disabled={isSaving}>

                      <Save className="w-4 h-4 mr-2" />
                      {isSaving ? 'Saving...' : 'Save Category'}
                    </Button>
                  </div>
                </form>
              </Card>
            </motion.div>
          }
        </AnimatePresence>

        {isLoading ?
          <div className="text-center py-16">
            <p className="text-gray-500">Loading categories...</p>
          </div> :

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {categories.map((category) =>
                <motion.div
                  key={category.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}>

                  <Link to={createPageUrl("Inventory") + "?category=" + encodeURIComponent(category.name)}>
                    <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3 flex-1">
                            <div className={`p-3 rounded-xl ${getColorClass(category.color)} bg-opacity-20`}>
                              <Tag className="w-6 h-6" />
                            </div>
                            <div>
                              <h3 className="font-bold text-lg text-gray-900">{category.name}</h3>
                              <Badge className={`${getColorClass(category.color)} border mt-1`}>
                                {category.color}
                              </Badge>
                            </div>
                          </div>
                          {isAdmin &&
                            <div className="flex gap-2" onClick={(e) => e.stopPropagation()}> {/* Prevent Link navigation when clicking buttons */}
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                  e.stopPropagation(); // Ensure event doesn't bubble up to the Link
                                  handleEdit(category);
                                }}
                                className="text-gray-400 hover:text-gray-600 hover:bg-gray-100">

                                <Pencil className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                  e.stopPropagation(); // Ensure event doesn't bubble up to the Link
                                  handleDelete(category.id);
                                }}
                                className="text-gray-400 hover:text-red-600 hover:bg-red-50">

                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          }
                        </div>
                        {category.description &&
                          <p className="text-gray-600 text-sm">{category.description}</p>
                        }
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        }

        {categories.length === 0 && !isLoading && !showForm &&
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Tag className="w-10 h-10 text-gray-400" />
            </div>
            <p className="text-gray-500 text-lg mb-2">No categories yet</p>
            <p className="text-gray-400 mb-6">Create your first category to organize inventory</p>
            {isAdmin &&
              <Button
                onClick={() => setShowForm(true)}
                className="bg-amber-500 hover:bg-amber-600 text-white">

                <Plus className="w-4 h-4 mr-2" />
                Add Category
              </Button>
            }
          </div>
        }
      </div>
    </div>);

}
