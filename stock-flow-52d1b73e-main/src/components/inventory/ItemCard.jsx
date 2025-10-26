
import React, { useState, useEffect } from 'react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Package, MapPin, AlertCircle, Pencil, Plus, Minus, TrendingDown, Layers, Building, User, Phone, Mail, MapPin as LocationIcon } from "lucide-react";
import { motion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Supplier } from "@/api/entities";

const getCategoryColorClass = (categoryName) => {
  const colorMap = {
    'blue': "bg-blue-100 text-blue-800 border-blue-200",
    'green': "bg-green-100 text-green-800 border-green-200",
    'purple': "bg-purple-100 text-purple-800 border-purple-200",
    'orange': "bg-orange-100 text-orange-800 border-orange-200",
    'pink': "bg-pink-100 text-pink-800 border-pink-200",
    'indigo': "bg-indigo-100 text-indigo-800 border-indigo-200",
    'red': "bg-red-100 text-red-800 border-red-200",
    'amber': "bg-amber-100 text-amber-800 border-amber-200",
  };
  return colorMap[categoryName?.toLowerCase()] || "bg-gray-100 text-gray-800 border-gray-200";
};

export default function ItemCard({ item, onEdit, onAdjustStock, onConsume, zoneCapacity, canEdit = true }) {
  const [showSupplierDialog, setShowSupplierDialog] = useState(false);
  const [supplierDetails, setSupplierDetails] = useState(null);
  const [isLoadingSupplier, setIsLoadingSupplier] = useState(false);

  const isLowStock = item.quantity <= item.min_quantity;
  const isAtCapacity = zoneCapacity && item.quantity >= zoneCapacity;

  const handleSupplierClick = async () => {
    if (!item.supplier) return;
    
    setIsLoadingSupplier(true);
    setShowSupplierDialog(true);
    
    try {
      const suppliers = await Supplier.filter({ business_name: item.supplier });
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

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card className="overflow-hidden border-none shadow-md hover:shadow-xl transition-all duration-300 bg-white">
          <div className="relative">
            {item.image_url ? (
              <img 
                src={item.image_url} 
                alt={item.name}
                className="w-full h-48 object-cover"
              />
            ) : (
              <div className="w-full h-48 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                <Package className="w-16 h-16 text-gray-400" />
              </div>
            )}
            {isLowStock && (
              <div className="absolute top-3 right-3">
                <Badge className="bg-amber-500 text-white border-none shadow-lg flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Low Stock
                </Badge>
              </div>
            )}
            {isAtCapacity && (
              <div className="absolute top-3 left-3">
                <Badge className="bg-red-500 text-white border-none shadow-lg flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  At Capacity
                </Badge>
              </div>
            )}
          </div>
          
          <div className="p-5">
            <div className="flex justify-between items-start mb-3">
              <div className="flex-1">
                <h3 className="font-bold text-lg text-gray-900 mb-1">{item.name}</h3>
                <p className="text-sm text-gray-500">SKU: {item.sku || 'N/A'}</p>
                {item.item_size && (
                  <p className="text-sm text-gray-500">Size: {item.item_size}</p>
                )}
              </div>
              {canEdit && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onEdit(item)}
                  className="text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                >
                  <Pencil className="w-4 h-4" />
                </Button>
              )}
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              {item.category && (
                <Badge className={`${getCategoryColorClass(item.category)} border font-medium`}>
                  {item.category}
                </Badge>
              )}
              {item.zone && (
                <Badge variant="outline" className="flex items-center gap-1">
                  <Layers className="w-3 h-3" />
                  {item.zone}
                </Badge>
              )}
              {item.location && (
                <Badge variant="outline" className="flex items-center gap-1 text-xs">
                  <MapPin className="w-3 h-3" />
                  {item.location}
                </Badge>
              )}
            </div>

            {item.supplier && (
              <div 
                onClick={handleSupplierClick}
                className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-100 cursor-pointer hover:bg-blue-100 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4 text-blue-600" />
                  <div>
                    <p className="text-xs text-blue-600 font-medium">Supplier</p>
                    <p className="text-sm font-semibold text-blue-900">{item.supplier}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-600">Current Stock</span>
                <span className={`text-2xl font-bold ${isLowStock ? 'text-amber-600' : isAtCapacity ? 'text-red-600' : 'text-gray-900'}`}>
                  {item.quantity}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs text-gray-500">
                <span>Min: {item.min_quantity}</span>
                {zoneCapacity && <span>Max: {zoneCapacity}</span>}
                <span>{item.unit}</span>
              </div>
              {zoneCapacity && (
                <div className="mt-2">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all ${isAtCapacity ? 'bg-red-500' : 'bg-blue-500'}`}
                      style={{ width: `${Math.min((item.quantity / zoneCapacity) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              {canEdit && (
                <div className="flex gap-2">
                  <Button
                    onClick={() => onAdjustStock(item, -1)}
                    disabled={item.quantity <= 0}
                    variant="outline"
                    className="flex-1 border-gray-300 hover:bg-gray-50"
                  >
                    <Minus className="w-4 h-4 mr-1" />
                    Remove
                  </Button>
                  <Button
                    onClick={() => onAdjustStock(item, 1)}
                    disabled={isAtCapacity}
                    className="flex-1 bg-amber-500 hover:bg-amber-600 text-white"
                    title={isAtCapacity ? 'Item is at zone capacity' : 'Add stock'}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add
                  </Button>
                </div>
              )}
              
              <Button
                onClick={() => onConsume(item)}
                disabled={item.quantity <= 0}
                variant="outline"
                className="w-full border-blue-300 text-blue-700 hover:bg-blue-50"
              >
                <TrendingDown className="w-4 h-4 mr-2" />
                Consume for Job
              </Button>
            </div>

            {item.cost_per_unit && (
              <div className="mt-4 pt-4 border-t border-gray-100 text-sm text-gray-600">
                Value: ${(item.quantity * item.cost_per_unit).toFixed(2)}
              </div>
            )}
          </div>
        </Card>
      </motion.div>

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
              <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">Supplier details not found</p>
              <p className="text-sm text-gray-400 mt-1">
                This supplier may not be in the system yet
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
