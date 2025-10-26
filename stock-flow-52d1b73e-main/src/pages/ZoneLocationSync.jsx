
import React, { useState, useEffect } from "react";
import { Zone } from "@/api/entities";
import { Location } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, CheckCircle, RefreshCw } from "lucide-react";

export default function ZoneLocationSync({ currentUser }) {
  const [zones, setZones] = useState([]);
  const [locations, setLocations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncResults, setSyncResults] = useState(null);

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const accessLevel = getUserAccessLevel();
  const isAdmin = accessLevel === 'admin';

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    const [zonesData, locationsData] = await Promise.all([
      Zone.list(),
      Location.list()
    ]);
    setZones(zonesData);
    setLocations(locationsData);
    setIsLoading(false);
  };

  const getLocationFromZoneName = (zoneName) => {
    if (!zoneName) return null;
    
    const zoneUpper = zoneName.toUpperCase();
    
    // Check two-character prefixes first
    const twoCharPrefix = zoneUpper.substring(0, 2);
    const twoCharMapping = {
      'YN': 'Yard - North',
      'YS': 'Yard - South'
    };
    
    if (twoCharMapping[twoCharPrefix]) {
      return twoCharMapping[twoCharPrefix];
    }
    
    // Check single-character prefixes
    const firstChar = zoneUpper.charAt(0);
    const singleCharMapping = {
      '3': 'Building 3',
      'O': 'Office',
      '4': 'Building 4',
      '5': 'Building 5'
    };
    
    return singleCharMapping[firstChar] || null;
  };

  const analyzeZones = () => {
    const analysis = zones.map(zone => {
      const expectedLocation = getLocationFromZoneName(zone.name);
      const currentLocation = zone.location || null;
      const needsUpdate = expectedLocation && expectedLocation !== currentLocation;
      
      return {
        zone,
        expectedLocation,
        currentLocation,
        needsUpdate
      };
    });
    
    return analysis;
  };

  const handleSync = async () => {
    if (!isAdmin) {
      alert("Only administrators can sync zone locations.");
      return;
    }

    setIsSyncing(true);
    const analysis = analyzeZones();
    const results = {
      updated: 0,
      skipped: 0,
      errors: []
    };

    for (const item of analysis) {
      if (item.needsUpdate) {
        try {
          await Zone.update(item.zone.id, {
            ...item.zone,
            location: item.expectedLocation
          });
          results.updated++;
        } catch (error) {
          results.errors.push(`Failed to update ${item.zone.name}: ${error.message}`);
        }
      } else {
        results.skipped++;
      }
    }

    setSyncResults(results);
    setIsSyncing(false);
    await loadData();
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <p className="text-gray-700 text-lg font-semibold mb-2">Access Denied</p>
          <p className="text-gray-500">Only administrators can access this page.</p>
        </div>
      </div>
    );
  }

  const analysis = analyzeZones();
  const needsUpdate = analysis.filter(a => a.needsUpdate);

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-green-700 mb-2 font-bold md:text-4xl">Zone-Location Sync</h1>
          <p className="text-gray-600">Automatically associate zones with locations based on naming convention</p>
        </div>

        <Card className="border-none shadow-md mb-6">
          <CardHeader className="border-b border-gray-100">
            <CardTitle>Naming Convention Rules</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-2 text-sm">
              <p className="flex items-center gap-2">
                <Badge variant="outline">3*</Badge>
                <span className="text-gray-600">Zones starting with "3" → Building 3</span>
              </p>
              <p className="flex items-center gap-2">
                <Badge variant="outline">O*</Badge>
                <span className="text-gray-600">Zones starting with "O" → Office</span>
              </p>
              <p className="flex items-center gap-2">
                <Badge variant="outline">4*</Badge>
                <span className="text-gray-600">Zones starting with "4" → Building 4</span>
              </p>
              <p className="flex items-center gap-2">
                <Badge variant="outline">5*</Badge>
                <span className="text-gray-600">Zones starting with "5" → Building 5</span>
              </p>
              <p className="flex items-center gap-2">
                <Badge variant="outline">YN*</Badge>
                <span className="text-gray-600">Zones starting with "YN" → Yard - North</span>
              </p>
              <p className="flex items-center gap-2">
                <Badge variant="outline">YS*</Badge>
                <span className="text-gray-600">Zones starting with "YS" → Yard - South</span>
              </p>
            </div>
          </CardContent>
        </Card>

        {syncResults && (
          <Card className="border-none shadow-md mb-6 bg-green-50">
            <CardContent className="p-6">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-6 h-6 text-green-600 mt-1" />
                <div>
                  <h3 className="font-semibold text-green-900 mb-2">Sync Complete</h3>
                  <p className="text-sm text-green-800">
                    Updated: {syncResults.updated} zones | Skipped: {syncResults.skipped} zones
                  </p>
                  {syncResults.errors.length > 0 && (
                    <div className="mt-3 text-sm text-red-600">
                      <p className="font-medium">Errors:</p>
                      <ul className="list-disc list-inside">
                        {syncResults.errors.map((err, idx) => (
                          <li key={idx}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="border-none shadow-md mb-6">
          <CardHeader className="border-b border-gray-100">
            <CardTitle>Zone Analysis</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {isLoading ? (
              <p className="text-gray-500">Loading zones...</p>
            ) : (
              <>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">
                      Total Zones: <strong>{zones.length}</strong>
                    </p>
                    <p className="text-sm text-gray-600">
                      Needs Update: <strong className="text-amber-600">{needsUpdate.length}</strong>
                    </p>
                  </div>
                  <Button
                    onClick={handleSync}
                    disabled={isSyncing || needsUpdate.length === 0}
                    className="bg-amber-500 hover:bg-amber-600 text-white"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
                    {isSyncing ? 'Syncing...' : 'Sync Now'}
                  </Button>
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {analysis.map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg border ${
                        item.needsUpdate ? 'border-amber-300 bg-amber-50' : 'border-gray-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900">{item.zone.name}</p>
                          <p className="text-sm text-gray-600">
                            Current: {item.currentLocation || <span className="text-gray-400">None</span>}
                            {item.needsUpdate && (
                              <span className="ml-2 text-amber-600">
                                → {item.expectedLocation}
                              </span>
                            )}
                          </p>
                        </div>
                        {item.needsUpdate ? (
                          <Badge className="bg-amber-500 text-white">Needs Update</Badge>
                        ) : (
                          <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
                            OK
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
