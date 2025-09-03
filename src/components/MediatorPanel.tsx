import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { Id } from "../../convex/_generated/dataModel";

export function MediatorPanel() {
  const [activeSection, setActiveSection] = useState<"tasks" | "users" | "meetings">("tasks");
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    assignedTo: "",
    meetingId: "",
    priority: "medium" as "low" | "medium" | "high",
    dueDate: "",
  });

  const users = useQuery(api.users.getAllUsers);
  const meetings = useQuery(api.meetings.getAllMeetings);
  const allTasks = useQuery(api.tasks.getAllTasks);
  
  const createTask = useMutation(api.tasks.createTask);
  const updateTaskStatus = useMutation(api.tasks.updateTaskStatus);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title || !newTask.assignedTo || !newTask.meetingId) return;

    try {
      await createTask({
        title: newTask.title,
        description: newTask.description || undefined,
        assignedTo: newTask.assignedTo as Id<"users">,
        meetingId: newTask.meetingId as Id<"meetings">,
        priority: newTask.priority,
        dueDate: newTask.dueDate ? new Date(newTask.dueDate).getTime() : undefined,
      });
      
      setNewTask({
        title: "",
        description: "",
        assignedTo: "",
        meetingId: "",
        priority: "medium",
        dueDate: "",
      });
      setShowCreateTask(false);
      toast.success("Task created successfully!");
    } catch (error) {
      toast.error("Failed to create task");
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, status: "pending" | "completed" | "strike") => {
    try {
      await updateTaskStatus({
        taskId: taskId as Id<"tasks">,
        status,
      });
      toast.success("Task status updated!");
    } catch (error) {
      toast.error("Failed to update task status");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Mediator Panel</h2>
      </div>

      {/* Section Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: "tasks", label: "Task Management" },
            { id: "users", label: "User Management" },
            { id: "meetings", label: "Meeting Management" },
          ].map((section) => (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeSection === section.id
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              {section.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Task Management */}
      {activeSection === "tasks" && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-semibold">Task Management</h3>
            <button
              onClick={() => setShowCreateTask(!showCreateTask)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              {showCreateTask ? "Cancel" : "Create Task"}
            </button>
          </div>

          {showCreateTask && (
            <div className="bg-white p-6 rounded-lg border shadow-sm">
              <h4 className="text-lg font-semibold mb-4">Create New Task</h4>
              <form onSubmit={handleCreateTask} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Task Title
                    </label>
                    <input
                      type="text"
                      value={newTask.title}
                      onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Priority
                    </label>
                    <select
                      value={newTask.priority}
                      onChange={(e) => setNewTask({ ...newTask, priority: e.target.value as any })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={newTask.description}
                    onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Assign To
                    </label>
                    <select
                      value={newTask.assignedTo}
                      onChange={(e) => setNewTask({ ...newTask, assignedTo: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select user...</option>
                      {users?.map((user) => (
                        <option key={user._id} value={user._id}>
                          {user.name} ({user.role})
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Meeting
                    </label>
                    <select
                      value={newTask.meetingId}
                      onChange={(e) => setNewTask({ ...newTask, meetingId: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select meeting...</option>
                      {meetings?.map((meeting) => (
                        <option key={meeting._id} value={meeting._id}>
                          {meeting.title} - {new Date(meeting.date).toLocaleDateString()}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Due Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={newTask.dueDate}
                    onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                  >
                    Create Task
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateTask(false)}
                    className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Tasks List */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">All Tasks</h4>
            {allTasks?.map((task) => (
              <div key={task._id} className="bg-white p-4 rounded-lg border shadow-sm">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h5 className="font-semibold">{task.title}</h5>
                    <p className="text-sm text-gray-600">
                      Assigned to: {task.assignedTo?.name} | Priority: {task.priority} | Strikes: {task.strikes}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleUpdateTaskStatus(task._id, "completed")}
                      className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                      disabled={task.status === "completed"}
                    >
                      Complete
                    </button>
                    <button
                      onClick={() => handleUpdateTaskStatus(task._id, "strike")}
                      className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
                    >
                      Strike
                    </button>
                  </div>
                </div>
                {task.description && (
                  <p className="text-sm text-gray-700 mb-2">{task.description}</p>
                )}
                <div className="text-xs text-gray-500">
                  Status: {task.status} | Meeting: {task.meeting?.title}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* User Management */}
      {activeSection === "users" && (
        <div className="space-y-6">
          <h3 className="text-xl font-semibold">User Management</h3>
          <div className="grid gap-4">
            {users?.map((user) => (
              <div key={user._id} className="bg-white p-4 rounded-lg border shadow-sm">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="font-semibold">{user.name}</h4>
                    <p className="text-sm text-gray-600">{user.email}</p>
                    <p className="text-sm text-gray-500 capitalize">{user.role.replace("_", " ")}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded text-xs ${
                      user.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                    }`}>
                      {user.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Meeting Management */}
      {activeSection === "meetings" && (
        <div className="space-y-6">
          <h3 className="text-xl font-semibold">Meeting Management</h3>
          <div className="grid gap-4">
            {meetings?.map((meeting) => (
              <div key={meeting._id} className="bg-white p-4 rounded-lg border shadow-sm">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-semibold">{meeting.title}</h4>
                    <p className="text-sm text-gray-600">
                      {new Date(meeting.date).toLocaleDateString()} at{" "}
                      {new Date(meeting.date).toLocaleTimeString()}
                    </p>
                    <p className="text-sm text-gray-500">
                      Attendees: {meeting.attendeeDetails.length}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs ${
                    meeting.status === "completed" ? "bg-green-100 text-green-800" :
                    meeting.status === "in_progress" ? "bg-yellow-100 text-yellow-800" :
                    "bg-blue-100 text-blue-800"
                  }`}>
                    {meeting.status.replace("_", " ").toUpperCase()}
                  </span>
                </div>
                {meeting.memo && (
                  <p className="text-sm text-gray-700 mt-2 p-2 bg-gray-50 rounded">
                    {meeting.memo}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
