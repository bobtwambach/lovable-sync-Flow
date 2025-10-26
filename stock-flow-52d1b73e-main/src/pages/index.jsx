import Layout from "./Layout.jsx";

import Dashboard from "./Dashboard";

import Inventory from "./Inventory";

import Categories from "./Categories";

import Locations from "./Locations";

import Jobs from "./Jobs";

import ConsumptionReport from "./ConsumptionReport";

import LowStockReport from "./LowStockReport";

import UserManagement from "./UserManagement";

import JobDetails from "./JobDetails";

import InventoryReconciliation from "./InventoryReconciliation";

import ZoneManagement from "./ZoneManagement";

import ZoneLocationSync from "./ZoneLocationSync";

import Suppliers from "./Suppliers";

import LandscapeSchedule from "./LandscapeSchedule";

import CrewManagement from "./CrewManagement";

import EquipmentManagement from "./EquipmentManagement";

import Home from "./Home";

import LandscapeMonitor from "./LandscapeMonitor";

import CrewScheduleDelay from "./CrewScheduleDelay";

import EquipmentMonitor from "./EquipmentMonitor";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Dashboard: Dashboard,
    
    Inventory: Inventory,
    
    Categories: Categories,
    
    Locations: Locations,
    
    Jobs: Jobs,
    
    ConsumptionReport: ConsumptionReport,
    
    LowStockReport: LowStockReport,
    
    UserManagement: UserManagement,
    
    JobDetails: JobDetails,
    
    InventoryReconciliation: InventoryReconciliation,
    
    ZoneManagement: ZoneManagement,
    
    ZoneLocationSync: ZoneLocationSync,
    
    Suppliers: Suppliers,
    
    LandscapeSchedule: LandscapeSchedule,
    
    CrewManagement: CrewManagement,
    
    EquipmentManagement: EquipmentManagement,
    
    Home: Home,
    
    LandscapeMonitor: LandscapeMonitor,
    
    CrewScheduleDelay: CrewScheduleDelay,
    
    EquipmentMonitor: EquipmentMonitor,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Dashboard />} />
                
                
                <Route path="/Dashboard" element={<Dashboard />} />
                
                <Route path="/Inventory" element={<Inventory />} />
                
                <Route path="/Categories" element={<Categories />} />
                
                <Route path="/Locations" element={<Locations />} />
                
                <Route path="/Jobs" element={<Jobs />} />
                
                <Route path="/ConsumptionReport" element={<ConsumptionReport />} />
                
                <Route path="/LowStockReport" element={<LowStockReport />} />
                
                <Route path="/UserManagement" element={<UserManagement />} />
                
                <Route path="/JobDetails" element={<JobDetails />} />
                
                <Route path="/InventoryReconciliation" element={<InventoryReconciliation />} />
                
                <Route path="/ZoneManagement" element={<ZoneManagement />} />
                
                <Route path="/ZoneLocationSync" element={<ZoneLocationSync />} />
                
                <Route path="/Suppliers" element={<Suppliers />} />
                
                <Route path="/LandscapeSchedule" element={<LandscapeSchedule />} />
                
                <Route path="/CrewManagement" element={<CrewManagement />} />
                
                <Route path="/EquipmentManagement" element={<EquipmentManagement />} />
                
                <Route path="/Home" element={<Home />} />
                
                <Route path="/LandscapeMonitor" element={<LandscapeMonitor />} />
                
                <Route path="/CrewScheduleDelay" element={<CrewScheduleDelay />} />
                
                <Route path="/EquipmentMonitor" element={<EquipmentMonitor />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}