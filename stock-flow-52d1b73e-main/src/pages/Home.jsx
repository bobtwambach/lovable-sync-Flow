import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { User } from "@/api/entities";
import { InventoryItem } from "@/api/entities";
import { InventoryConsumption } from "@/api/entities";
import { Job } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Package,
  AlertTriangle,
  DollarSign,
  TrendingUp,
  Plus,
  Briefcase,
  Calendar
} from "lucide-react";
import StatCard from "../components/inventory/StatCard";

export default function HomePage({ currentUser }) {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lowStockItems, setLowStockItems] = useState([]);

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [inventoryData] = await Promise.all([
        InventoryItem.list()
      ]);

      setItems(inventoryData);
      setLowStockItems(inventoryData.filter(item => item.quantity <= item.min_quantity));
    } catch (error) {
      console.error("Error loading dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const totalValue = items.reduce((sum, item) => sum + item.quantity * (item.cost_per_unit || 0), 0);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  if (accessLevel !== 'admin' && accessLevel !== 'manager') {
    return (
      <div className="min-h-screen p-6 md:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">Welcome to COSMOS</h1>
            <p className="text-gray-600">Carrington Operations System for Management and Organization Solutions</p>
          </div>

          <div className="text-center mt-12">
            <p className="text-gray-500 mb-6">Access the system features from the sidebar</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="text-green-700 p-6 min-h-screen md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-green-700 mb-2 font-bold md:text-4xl">HOME</h1>
            <p className="text-gray-600">Carrington Inventory Management Overview</p>
          </div>
          <Link to={createPageUrl("Inventory")}>
            <Button className="bg-amber-500 hover:bg-amber-600 text-white shadow-md px-6 py-3 rounded-lg transition-all duration-200">
              <Plus className="w-5 h-5 mr-2" />
              Consume Inventory
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard title="Total Items" value={totalItems} icon={Package} bgColor="bg-blue-500" trend="+12%" trendUp={true} />
          <StatCard title="Product Types" value={items.length} icon={TrendingUp} bgColor="bg-green-500" trend="+5%" trendUp={true} />
          <StatCard title="Low Stock Alerts" value={lowStockItems.length} icon={AlertTriangle} bgColor="bg-amber-500" />
          <StatCard title="Total Value" value={`$${totalValue.toFixed(2)}`} icon={DollarSign} bgColor="bg-purple-500" trend="+8%" trendUp={true} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Link to={createPageUrl("Jobs")}>
            <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer h-full">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-100 rounded-xl">
                    <Briefcase className="w-8 h-8 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-gray-900">Jobs</h3>
                    <p className="text-sm text-gray-600">Manage projects & tasks</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to={createPageUrl("LandscapeSchedule")}>
            <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer h-full">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-100 rounded-xl">
                    <Calendar className="w-8 h-8 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-gray-900">Schedule</h3>
                    <p className="text-sm text-gray-600">View team calendar</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to={createPageUrl("Inventory")}>
            <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer h-full">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-amber-100 rounded-xl">
                    <Package className="w-8 h-8 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-gray-900">Inventory</h3>
                    <p className="text-sm text-gray-600">Manage stock & assets</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to={createPageUrl("EquipmentManagement")}>
            <Card className="border-none shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer h-full">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-purple-100 rounded-xl">
                    <Package className="w-8 h-8 text-purple-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-gray-900">Equipment</h3>
                    <p className="text-sm text-gray-600">Manage equipment & assets</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        {lowStockItems.length > 0 && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-l-4 border-amber-500 rounded-lg p-6 shadow-md mb-8">
            <div className="flex items-center">
              <AlertTriangle className="w-6 h-6 text-amber-700 mr-3" />
              <div>
                <h3 className="font-bold text-amber-800">Low Stock Alert!</h3>
                <p className="text-sm text-amber-700">
                  {lowStockItems.length} item(s) are currently below their minimum quantity.
                  <Link to={createPageUrl("Inventory")} className="font-medium underline ml-1 hover:text-amber-900">
                    View Inventory
                  </Link>
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}