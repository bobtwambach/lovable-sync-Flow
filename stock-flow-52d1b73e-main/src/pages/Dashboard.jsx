
import React, { useState, useEffect } from "react";
import { InventoryItem } from "@/api/entities";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Package, AlertTriangle, DollarSign, TrendingUp, Plus } from "lucide-react";
import StatCard from "../components/inventory/StatCard";

export default function InventoryDashboard({ currentUser }) {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();

  useEffect(() => {
    const loadItems = async () => {
      setIsLoading(true);
      const data = await InventoryItem.list();
      setItems(data);
      setIsLoading(false);
    };

    if (accessLevel === 'admin' || accessLevel === 'manager') {
      loadItems();
    }
  }, [accessLevel]);

  if (accessLevel !== 'admin' && accessLevel !== 'manager') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <p className="text-gray-700 text-lg font-semibold mb-2">Access Denied</p>
          <p className="text-gray-500">You do not have permission to view this page.</p>
        </div>
      </div>);

  }

  const lowStockItems = items.filter((item) => item.quantity <= item.min_quantity);
  const totalValue = items.reduce((sum, item) => sum + item.quantity * (item.cost_per_unit || 0), 0);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="bg-slate-50 text-green-700 mb-2 font-bold md:text-4xl">Carrington Inventory Dashboard</h1>
            <p className="text-gray-600">Carrington Inventory Management</p>
          </div>
          <Link to={createPageUrl("Inventory")}>
            <Button className="bg-amber-500 hover:bg-amber-600 text-white shadow-md">
              <Plus className="w-5 h-5 mr-2" />
              Add Item
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard title="Total Items" value={totalItems} icon={Package} bgColor="bg-blue-500" trend="+12%" trendUp={true} />
          <StatCard title="Product Types" value={items.length} icon={TrendingUp} bgColor="bg-green-500" trend="+5%" trendUp={true} />
          <StatCard title="Low Stock Alerts" value={lowStockItems.length} icon={AlertTriangle} bgColor="bg-amber-500" />
          <StatCard title="Total Value" value={`$${totalValue.toFixed(2)}`} icon={DollarSign} bgColor="bg-purple-500" trend="+8%" trendUp={true} />
        </div>

        {lowStockItems.length > 0 &&
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-l-4 border-amber-500 rounded-lg p-6 shadow-md mb-8">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-500 rounded-lg">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-900 mb-2">Low Stock Alert</h3>
                <p className="text-gray-700 mb-4">{lowStockItems.length} item{lowStockItems.length > 1 ? 's are' : ' is'} running low on stock</p>
                <div className="space-y-2">
                  {lowStockItems.slice(0, 5).map((item) =>
                <div key={item.id} className="flex justify-between items-center bg-white rounded-lg px-4 py-3 shadow-sm">
                      <div>
                        <p className="font-semibold text-gray-900">{item.name}</p>
                        <p className="text-sm text-gray-500">SKU: {item.sku || 'N/A'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-amber-600 font-bold">{item.quantity} {item.unit}</p>
                        <p className="text-xs text-gray-500">Min: {item.min_quantity}</p>
                      </div>
                    </div>
                )}
                </div>
                <Link to={createPageUrl("LowStockReport")}>
                  <Button variant="outline" className="mt-4 border-amber-500 text-amber-600 hover:bg-amber-50">View Full Report</Button>
                </Link>
              </div>
            </div>
          </div>
        }

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link to={createPageUrl("Inventory")}>
              <Button variant="outline" className="w-full h-20 flex flex-col items-center justify-center gap-2 hover:bg-blue-50 hover:border-blue-300">
                <Package className="w-6 h-6 text-blue-600" />
                <span className="text-sm font-medium">Manage Inventory</span>
              </Button>
            </Link>
            <Link to={createPageUrl("Jobs")}>
              <Button variant="outline" className="w-full h-20 flex flex-col items-center justify-center gap-2 hover:bg-green-50 hover:border-green-300">
                <TrendingUp className="w-6 h-6 text-green-600" />
                <span className="text-sm font-medium">View Jobs</span>
              </Button>
            </Link>
            <Link to={createPageUrl("ConsumptionReport")}>
              <Button variant="outline" className="w-full h-20 flex flex-col items-center justify-center gap-2 hover:bg-purple-50 hover:border-purple-300">
                <DollarSign className="w-6 h-6 text-purple-600" />
                <span className="text-sm font-medium">Reports</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>);

}