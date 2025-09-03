import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { MeetingsList } from "./MeetingsList";
import { TasksList } from "./TasksList";
import { TasksCalendar } from "./TasksCalendar";
import { MediatorPanel } from "./MediatorPanel";

type TabType = "meetings" | "tasks" | "calendar" | "admin";

interface DashboardProps {
  user: {
    _id: string;
    name: string;
    email: string;
    role: "mediator" | "council_member";
  };
}

export function Dashboard({ user }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<TabType>("meetings");
  
  const meetings = useQuery(api.meetings.getAllMeetings);
  const tasks = useQuery(api.tasks.getAllTasks);

  const tabs = [
    { id: "meetings" as const, label: "Meetings", icon: "📅" },
    { id: "tasks" as const, label: "My Tasks", icon: "✅" },
    { id: "calendar" as const, label: "Calendar", icon: "📆" },
    ...(user.role === "mediator" ? [{ id: "admin" as const, label: "Admin", icon: "⚙️" }] : []),
  ];

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome, {user.name}
        </h1>
        <p className="text-gray-600 capitalize">
          {user.role.replace("_", " ")} Dashboard
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="min-h-[400px]">
        {activeTab === "meetings" && (
          <MeetingsList meetings={meetings || []} currentUser={user} />
        )}
        
        {activeTab === "tasks" && (
          <TasksList currentUser={user} />
        )}
        
        {activeTab === "calendar" && (
          <TasksCalendar currentUser={user} />
        )}
        
        {activeTab === "admin" && user.role === "mediator" && (
          <MediatorPanel />
        )}
      </div>
    </div>
  );
}
