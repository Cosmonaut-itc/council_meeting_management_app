import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

interface TasksListProps {
  currentUser: {
    _id: string;
    name: string;
    role: "mediator" | "council_member";
  };
}

export function TasksList({ currentUser }: TasksListProps) {
  const myTasks = useQuery(api.tasks.getTasksByUser, { userId: currentUser._id as Id<"users"> });
  const allTasks = useQuery(api.tasks.getAllTasks);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "bg-red-100 text-red-800";
      case "medium": return "bg-yellow-100 text-yellow-800";
      case "low": return "bg-green-100 text-green-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-100 text-green-800";
      case "strike": return "bg-red-100 text-red-800";
      case "pending": return "bg-yellow-100 text-yellow-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">My Tasks</h2>
        
        {!myTasks || myTasks.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>No tasks assigned to you yet.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {myTasks.map((task) => (
              <div key={task._id} className="bg-white rounded-lg border shadow-sm p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">{task.title}</h3>
                  <div className="flex gap-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(task.priority)}`}>
                      {task.priority.toUpperCase()}
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
                      {task.status.toUpperCase()}
                    </span>
                  </div>
                </div>
                
                {task.description && (
                  <p className="text-gray-700 mb-2">{task.description}</p>
                )}
                
                <div className="text-sm text-gray-600 space-y-1">
                  <p>Assigned by: {task.assignedBy?.name}</p>
                  <p>Meeting: {task.meeting?.title}</p>
                  {task.dueDate && (
                    <p>Due: {new Date(task.dueDate).toLocaleDateString()}</p>
                  )}
                  {task.strikes > 0 && (
                    <p className="text-red-600 font-medium">Strikes: {task.strikes}</p>
                  )}
                  <p>Created: {new Date(task.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {currentUser.role === "mediator" && (
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">All Tasks</h2>
          
          {!allTasks || allTasks.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No tasks created yet.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {allTasks.map((task) => (
                <div key={task._id} className="bg-white rounded-lg border shadow-sm p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{task.title}</h3>
                    <div className="flex gap-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(task.priority)}`}>
                        {task.priority.toUpperCase()}
                      </span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
                        {task.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  
                  {task.description && (
                    <p className="text-gray-700 mb-2">{task.description}</p>
                  )}
                  
                  <div className="text-sm text-gray-600 space-y-1">
                    <p>Assigned to: {task.assignedTo?.name}</p>
                    <p>Meeting: {task.meeting?.title}</p>
                    {task.dueDate && (
                      <p>Due: {new Date(task.dueDate).toLocaleDateString()}</p>
                    )}
                    {task.strikes > 0 && (
                      <p className="text-red-600 font-medium">Strikes: {task.strikes}</p>
                    )}
                    <p>Created: {new Date(task.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
