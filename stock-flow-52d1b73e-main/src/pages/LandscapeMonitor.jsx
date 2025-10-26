
import React, { useState, useEffect } from "react";
import { Job } from "@/api/entities";
import { Crew } from "@/api/entities";
import { Equipment } from "@/api/entities";
import { User } from "@/api/entities";
import { UserTrainingProgress } from "@/api/entities/UserTrainingProgress";
import { UserQuizAttempt } from "@/api/entities/UserQuizAttempt";
import { InventoryItem } from "@/api/entities";
// TeamMemberProfile is no longer used, reverting to User entity
// import { TeamMemberProfile } from "@/api/entities/TeamMemberProfile";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar as CalendarIcon, Users, Wrench, Trophy, Award, Target, AlertTriangle } from "lucide-react";
import { format, startOfWeek, endOfWeek, addDays, isSameDay, isWithinInterval, parseISO } from "date-fns";

const getCrewColor = (crew) => {
  const colorMap = {
    blue: "bg-blue-500",
    green: "bg-green-500",
    purple: "bg-purple-500",
    orange: "bg-orange-500",
    pink: "bg-pink-500",
    indigo: "bg-indigo-500",
    red: "bg-red-500",
    yellow: "bg-yellow-500",
    teal: "bg-teal-500",
    cyan: "bg-cyan-500"
  };
  return colorMap[crew?.color || 'blue'] || 'bg-blue-500';
};

export default function LandscapeMonitor({ currentUser }) {
  const [jobs, setJobs] = useState([]);
  const [crews, setCrews] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [users, setUsers] = useState([]); // Re-added users state
  const [inventoryItems, setInventoryItems] = useState([]);
  // teamMemberProfiles state is no longer needed
  // const [teamMemberProfiles, setTeamMemberProfiles] = useState([]);
  const [leaderboards, setLeaderboards] = useState({
    subjects: [],
    quizzes: [],
    series: []
  });
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();

    // Update time every minute
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    // Refresh data every 5 minutes
    const dataRefresh = setInterval(() => {
      loadData();
    }, 300000);

    return () => {
      clearInterval(timer);
      clearInterval(dataRefresh);
    };
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Add small delay to avoid rapid-fire API calls and potential rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));

      const [
        jobsData,
        crewsData,
        equipmentData,
        inventoryData,
        usersData, // Fetch User data
        allProgressData,
        allAttemptsData
      ] = await Promise.all([
        Job.list("start_date"),
        Crew.list(),
        Equipment.list(),
        InventoryItem.list(),
        User.list(), // Call User.list()
        UserTrainingProgress.list(),
        UserQuizAttempt.list()
      ]);

      setJobs(jobsData.filter(j => !j.is_archived));
      setCrews(crewsData);
      setEquipment(equipmentData);
      setInventoryItems(inventoryData);
      setUsers(usersData); // Set the fetched users

      const rankings = await calculateLeaderboards(allProgressData, allAttemptsData, usersData); // Pass usersData
      setLeaderboards(rankings);
    } catch (error) {
      console.error("Error loading data:", error);
      if (error.response?.status === 429) {
        console.warn("Rate limit hit, will retry on next interval");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const calculateLeaderboards = async (allProgress, allAttempts, usersData) => { // Updated parameters to usersData
    try {
      // The outline removes the landscape division filter. Following the outline.

      // Most Subjects Completed
      const subjectCounts = {};
      allProgress.forEach((p) => {
        if (p.completed) {
          subjectCounts[p.user_id] = (subjectCounts[p.user_id] || 0) + 1;
        }
      });
      const subjectRanking = Object.entries(subjectCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .map(([userId], index) => {
          const user = usersData.find((u) => u.id === userId); // Find user by id
          return {
            rank: index + 1,
            name: user?.display_name || user?.full_name || "Unknown", // Use user display_name or full_name
            count: subjectCounts[userId]
          };
        });

      // Quiz Score Leaders
      const userQuizScores = {};
      allAttempts.forEach((attempt) => {
        if (attempt.quiz_id && !attempt.series_id) {
          if (!userQuizScores[attempt.user_id]) {
            userQuizScores[attempt.user_id] = [];
          }
          userQuizScores[attempt.user_id].push(attempt.score);
        }
      });
      const quizRanking = Object.entries(userQuizScores)
        .map(([userId, scores]) => ({
          userId,
          avgScore: scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0
        }))
        .filter((item) => item.avgScore > 0)
        .sort((a, b) => b.avgScore - a.avgScore)
        .slice(0, 3)
        .map((item, index) => {
          const user = usersData.find((u) => u.id === item.userId); // Find user by id
          return {
            rank: index + 1,
            name: user?.display_name || user?.full_name || "Unknown", // Use user display_name or full_name
            score: Math.round(item.avgScore)
          };
        });

      // Series Test Score Leaders
      const userSeriesScores = {};
      allAttempts.forEach((attempt) => {
        if (attempt.series_id) {
          if (!userSeriesScores[attempt.user_id]) {
            userSeriesScores[attempt.user_id] = [];
          }
          userSeriesScores[attempt.user_id].push(attempt.score);
        }
      });
      const seriesRanking = Object.entries(userSeriesScores)
        .map(([userId, scores]) => ({
          userId,
          avgScore: scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0
        }))
        .filter((item) => item.avgScore > 0)
        .sort((a, b) => b.avgScore - a.avgScore)
        .slice(0, 3)
        .map((item, index) => {
          const user = usersData.find((u) => u.id === item.userId); // Find user by id
          return {
            rank: index + 1,
            name: user?.display_name || user?.full_name || "Unknown", // Use user display_name or full_name
            score: Math.round(item.avgScore)
          };
        });

      // Returning the structured object as per outline
      return {
        subjects: subjectRanking,
        quizzes: quizRanking,
        series: seriesRanking
      };
    } catch (error) {
      console.error("Error calculating leaderboards:", error);
      return { subjects: [], quizzes: [], series: [] }; // Return empty arrays on error
    }
  };

  const getCurrentWeekDays = () => {
    const today = currentTime;
    const weekStart = startOfWeek(today, { weekStartsOn: 1 }); // Monday
    const days = [];
    for (let i = 0; i < 5; i++) { // Changed from 7 to 5 to only show weekdays
      days.push(addDays(weekStart, i));
    }
    return days;
  };

  const getJobsForDay = (date) => {
    return jobs.filter(job => {
      if (!job.start_date || !job.end_date) return false;
      const jobStart = parseISO(job.start_date);
      const jobEnd = parseISO(job.end_date);
      return isWithinInterval(date, { start: jobStart, end: jobEnd });
    });
  };

  const getTodayJobsByCrew = () => {
    const today = currentTime;
    const todayJobs = getJobsForDay(today);

    const jobsByCrew = {};
    crews.forEach(crew => {
      jobsByCrew[crew.id] = todayJobs.filter(job => job.assigned_crew_id === crew.id);
    });

    return jobsByCrew;
  };

  const getEquipmentName = (equipmentId) => {
    const eq = equipment.find(e => e.id === equipmentId);
    return eq?.name || "Unknown";
  };

  const getEmployeeName = (userId) => { // Updated function to use users state
    if (!userId) return null;
    const user = users.find(u => u.id === userId); // Find user by id
    return user?.display_name || user?.full_name || null; // Use user display_name or full_name
  };

  const getLowStockItems = () => {
    return inventoryItems.filter(item => item.quantity <= item.min_quantity && item.quantity < 10);
  };

  const weekDays = getCurrentWeekDays();
  const todayJobsByCrew = getTodayJobsByCrew();
  const today = currentTime;
  const lowStockItems = getLowStockItems();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-8">
      <div className="max-w-[1920px] mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-6xl font-bold text-white mb-4">Landscape Monitor</h1>
          <div className="flex justify-center items-center gap-6 text-2xl text-gray-300">
            <span>{format(currentTime, 'EEEE, MMMM do, yyyy')}</span>
            <span className="text-amber-400 font-bold">{format(currentTime, 'h:mm a')}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-8 mb-8">
          {/* Left Column - Weekly Schedule */}
          <div className="col-span-2 space-y-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-6">
                <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                  <CalendarIcon className="w-8 h-8 text-blue-400" />
                  This Week's Schedule
                </h2>

                <div className="space-y-4">
                  {weekDays.map((day) => {
                    const dayJobs = getJobsForDay(day);
                    const isToday = isSameDay(day, today);

                    return (
                      <div
                        key={day.toString()}
                        className={`p-4 rounded-lg ${
                          isToday ? 'bg-blue-900 border-2 border-blue-400' : 'bg-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <h3 className={`text-2xl font-bold ${
                            isToday ? 'text-blue-300' : 'text-white'
                          }`}>
                            {format(day, 'EEEE, MMM d')}
                            {isToday && <span className="ml-3 text-amber-400">TODAY</span>}
                          </h3>
                          <Badge className={`text-lg px-3 py-1 ${
                            dayJobs.length > 0 ? 'bg-green-600' : 'bg-gray-600'
                          }`}>
                            {dayJobs.length} Job{dayJobs.length !== 1 ? 's' : ''}
                          </Badge>
                        </div>

                        {dayJobs.length > 0 ? (
                          <div className="grid grid-cols-2 gap-2">
                            {dayJobs.map((job) => {
                              const crew = crews.find(c => c.id === job.assigned_crew_id);
                              const colorClass = getCrewColor(crew);
                              return (
                                <div
                                  key={job.id}
                                  className={`${colorClass} text-white px-3 py-2 rounded text-lg font-medium`}
                                >
                                  {job.name}
                                  {crew && <span className="block text-sm opacity-90">{crew.name}</span>}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-gray-400 text-lg">No jobs scheduled</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Crew Assignments and Training Leaders */}
          <div className="space-y-6">
            {/* Today's Crew Assignments */}
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-6">
                <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                  <Users className="w-8 h-8 text-amber-400" />
                  Today's Crew Assignments
                </h2>

                <div className="space-y-4">
                  {crews.map((crew) => {
                    const crewJobs = todayJobsByCrew[crew.id] || [];
                    const colorClass = getCrewColor(crew);

                    return (
                      <div key={crew.id} className="bg-slate-700 rounded-lg p-4">
                        <div className="flex items-center gap-3 mb-3">
                          <div className={`w-6 h-6 rounded-full ${colorClass}`} />
                          <h3 className="text-2xl font-bold text-white">{crew.name}</h3>
                          <Badge className="text-lg bg-slate-600">
                            {crewJobs.length} Job{crewJobs.length !== 1 ? 's' : ''}
                          </Badge>
                        </div>

                        {crewJobs.length > 0 ? (
                          <div className="space-y-3">
                            {crewJobs.map((job) => (
                              <div key={job.id} className="bg-slate-600 rounded-lg p-4">
                                <h4 className="text-xl font-bold text-white mb-2">{job.name}</h4>
                                {job.location && (
                                  <p className="text-gray-300 mb-2 text-lg">{job.location}</p>
                                )}

                                <div className="grid grid-cols-2 gap-3 mt-3">
                                  {job.assigned_employee_ids && job.assigned_employee_ids.length > 0 && (
                                    <div>
                                      <p className="text-sm text-gray-400 mb-1">Employees:</p>
                                      <div className="flex flex-wrap gap-1">
                                        {job.assigned_employee_ids.map(empId => (
                                          <Badge key={empId} variant="outline" className="bg-blue-900 border-blue-400 text-blue-200">
                                            {getEmployeeName(empId) || "Unknown"}
                                          </Badge>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {job.assigned_equipment_ids && job.assigned_equipment_ids.length > 0 && (
                                    <div>
                                      <p className="text-sm text-gray-400 mb-1">Equipment:</p>
                                      <div className="flex flex-wrap gap-1">
                                        {job.assigned_equipment_ids.map(eqId => (
                                          <Badge key={eqId} variant="outline" className="bg-amber-900 border-amber-400 text-amber-200">
                                            <Wrench className="w-3 h-3 mr-1" />
                                            {getEquipmentName(eqId)}
                                          </Badge>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-gray-400 text-lg">No jobs assigned today</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Training Leaderboards */}
            <Card className="bg-gradient-to-br from-purple-900 to-indigo-900 border-purple-700">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <Trophy className="w-8 h-8 text-amber-400" />
                  <h2 className="text-3xl font-bold text-white">Training Leaders</h2>
                </div>
                {/* Removed "Landscape Division" subheading as division filtering was removed per outline */}

                {/* Most Subjects Completed */}
                <div className="mb-8">
                  <div className="flex items-center gap-2 mb-4">
                    <Award className="w-6 h-6 text-green-400" />
                    <h3 className="text-xl font-bold text-white">Subjects Completed</h3>
                  </div>
                  {leaderboards.subjects.length === 0 ? (
                    <p className="text-gray-400">No data available</p>
                  ) : (
                    <div className="space-y-2">
                      {leaderboards.subjects.map((leader) => (
                        <div
                          key={leader.rank}
                          className={`flex items-center justify-between p-3 rounded-lg ${
                            leader.rank === 1 ? 'bg-amber-900 border-2 border-amber-400' :
                            leader.rank === 2 ? 'bg-slate-700 border-2 border-gray-400' :
                            leader.rank === 3 ? 'bg-orange-900 border-2 border-orange-600' :
                            'bg-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`text-2xl font-bold ${
                              leader.rank === 1 ? 'text-amber-400' :
                              leader.rank === 2 ? 'text-gray-300' :
                              leader.rank === 3 ? 'text-orange-400' :
                              'text-white'
                            }`}>
                              #{leader.rank}
                            </span>
                            <span className="text-white text-lg font-medium">{leader.name}</span>
                          </div>
                          <Badge className="text-lg bg-green-600 px-3 py-1">
                            {leader.count}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quiz Score Leaders */}
                <div className="mb-8">
                  <div className="flex items-center gap-2 mb-4">
                    <Target className="w-6 h-6 text-blue-400" />
                    <h3 className="text-xl font-bold text-white">Quiz Scores</h3>
                  </div>
                  {leaderboards.quizzes.length === 0 ? (
                    <p className="text-gray-400">No data available</p>
                  ) : (
                    <div className="space-y-2">
                      {leaderboards.quizzes.map((leader) => (
                        <div
                          key={leader.rank}
                          className={`flex items-center justify-between p-3 rounded-lg ${
                            leader.rank === 1 ? 'bg-amber-900 border-2 border-amber-400' :
                            leader.rank === 2 ? 'bg-slate-700 border-2 border-gray-400' :
                            leader.rank === 3 ? 'bg-orange-900 border-2 border-orange-600' :
                            'bg-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`text-2xl font-bold ${
                              leader.rank === 1 ? 'text-amber-400' :
                              leader.rank === 2 ? 'text-gray-300' :
                              leader.rank === 3 ? 'text-orange-400' :
                              'text-white'
                            }`}>
                              #{leader.rank}
                            </span>
                            <span className="text-white text-lg font-medium">{leader.name}</span>
                          </div>
                          <Badge className="text-lg bg-blue-600 px-3 py-1">
                            {leader.score}%
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Series Test Score Leaders */}
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <Trophy className="w-6 h-6 text-purple-400" />
                    <h3 className="text-xl font-bold text-white">Series Tests</h3>
                  </div>
                  {leaderboards.series.length === 0 ? (
                    <p className="text-gray-400">No data available</p>
                  ) : (
                    <div className="space-y-2">
                      {leaderboards.series.map((leader) => (
                        <div
                          key={leader.rank}
                          className={`flex items-center justify-between p-3 rounded-lg ${
                            leader.rank === 1 ? 'bg-amber-900 border-2 border-amber-400' :
                            leader.rank === 2 ? 'bg-slate-700 border-2 border-gray-400' :
                            leader.rank === 3 ? 'bg-orange-900 border-2 border-orange-600' :
                            'bg-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`text-2xl font-bold ${
                              leader.rank === 1 ? 'text-amber-400' :
                              leader.rank === 2 ? 'text-gray-300' :
                              leader.rank === 3 ? 'text-orange-400' :
                              'text-white'
                            }`}>
                              #{leader.rank}
                            </span>
                            <span className="text-white text-lg font-medium">{leader.name}</span>
                          </div>
                          <Badge className="text-lg bg-purple-600 px-3 py-1">
                            {leader.score}%
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Low Stock Alert - Full Width at Bottom */}
        {lowStockItems.length > 0 && (
          <div className="mb-8">
            <Card className="bg-red-900 border-red-700">
              <CardContent className="p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="p-3 bg-red-800 rounded-xl">
                    <AlertTriangle className="w-8 h-8 text-red-200" />
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold text-red-100">Low Stock Alert</h2>
                    <p className="text-red-200 text-lg">{lowStockItems.length} item{lowStockItems.length !== 1 ? 's' : ''} critically low on inventory</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {lowStockItems.slice(0, 8).map((item) => (
                    <div key={item.id} className="bg-red-800 rounded-lg p-3 border-2 border-red-600">
                      <p className="text-red-100 font-bold text-lg mb-1">{item.name}</p>
                      <div className="flex justify-between items-center">
                        <span className="text-red-200 text-sm">Stock: {item.quantity} {item.unit}</span>
                        <Badge className="bg-red-700 text-red-100">
                          Min: {item.min_quantity}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
