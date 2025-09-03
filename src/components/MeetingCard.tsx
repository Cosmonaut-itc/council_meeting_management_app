import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { Id } from "../../convex/_generated/dataModel";

interface MeetingCardProps {
  meeting: {
    _id: string;
    title: string;
    date: number;
    status: "scheduled" | "in_progress" | "completed";
    mediator: any;
    memo?: string;
  };
  currentUser: {
    _id: string;
    role: "mediator" | "council_member";
  };
}

export function MeetingCard({ meeting, currentUser }: MeetingCardProps) {
  const [showTasks, setShowTasks] = useState(false);
  const [showAccords, setShowAccords] = useState(false);
  
  const tasks = useQuery(api.tasks.getTasksByMeeting, { meetingId: meeting._id as Id<"meetings"> });
  const accords = useQuery(api.accords.getAccordsByMeeting, { meetingId: meeting._id as Id<"meetings"> });
  const updateStatus = useMutation(api.meetings.updateMeetingStatus);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled": return "bg-blue-100 text-blue-800";
      case "in_progress": return "bg-yellow-100 text-yellow-800";
      case "completed": return "bg-green-100 text-green-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const handleStatusChange = async (newStatus: "scheduled" | "in_progress" | "completed") => {
    try {
      await updateStatus({
        meetingId: meeting._id as Id<"meetings">,
        status: newStatus,
      });
      toast.success("Meeting status updated");
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  return (
    <div className="bg-white rounded-lg border shadow-sm p-6">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">{meeting.title}</h3>
          <p className="text-gray-600">
            {new Date(meeting.date).toLocaleDateString()} at{" "}
            {new Date(meeting.date).toLocaleTimeString()}
          </p>
          <p className="text-sm text-gray-500">Mediator: {meeting.mediator?.name}</p>
        </div>
        
        <div className="flex items-center gap-2">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(meeting.status)}`}>
            {meeting.status.replace("_", " ").toUpperCase()}
          </span>
          
          {currentUser.role === "mediator" && (
            <select
              value={meeting.status}
              onChange={(e) => handleStatusChange(e.target.value as any)}
              className="text-xs border border-gray-300 rounded px-2 py-1"
            >
              <option value="scheduled">Scheduled</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          )}
        </div>
      </div>

      {meeting.memo && (
        <div className="mb-4 p-3 bg-gray-50 rounded">
          <h4 className="font-medium text-gray-900 mb-1">Memo:</h4>
          <p className="text-gray-700 text-sm">{meeting.memo}</p>
        </div>
      )}

      <div className="flex gap-4 text-sm">
        <button
          onClick={() => setShowTasks(!showTasks)}
          className="text-blue-600 hover:text-blue-800 font-medium"
        >
          {showTasks ? "Hide" : "Show"} Tasks ({tasks?.length || 0})
        </button>
        
        <button
          onClick={() => setShowAccords(!showAccords)}
          className="text-green-600 hover:text-green-800 font-medium"
        >
          {showAccords ? "Hide" : "Show"} Accords ({accords?.length || 0})
        </button>
      </div>

      {showTasks && tasks && (
        <div className="mt-4 border-t pt-4">
          <h4 className="font-medium text-gray-900 mb-2">Meeting Tasks</h4>
          {tasks.length === 0 ? (
            <p className="text-gray-500 text-sm">No tasks assigned for this meeting.</p>
          ) : (
            <div className="space-y-2">
              {tasks.map((task) => (
                <div key={task._id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                  <div>
                    <p className="font-medium text-sm">{task.title}</p>
                    <p className="text-xs text-gray-600">
                      Assigned to: {task.assignedTo?.name} | Priority: {task.priority} | Strikes: {task.strikes}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs ${
                    task.status === "completed" ? "bg-green-100 text-green-800" :
                    task.status === "strike" ? "bg-red-100 text-red-800" :
                    "bg-yellow-100 text-yellow-800"
                  }`}>
                    {task.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showAccords && accords && (
        <div className="mt-4 border-t pt-4">
          <h4 className="font-medium text-gray-900 mb-2">Meeting Accords</h4>
          {accords.length === 0 ? (
            <p className="text-gray-500 text-sm">No accords proposed for this meeting.</p>
          ) : (
            <div className="space-y-2">
              {accords.map((accord) => (
                <div key={accord._id} className="p-2 bg-gray-50 rounded">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-sm">{accord.title}</p>
                      <p className="text-xs text-gray-600">Proposed by: {accord.proposedBy?.name}</p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs ${
                      accord.status === "approved" ? "bg-green-100 text-green-800" :
                      accord.status === "rejected" ? "bg-red-100 text-red-800" :
                      "bg-yellow-100 text-yellow-800"
                    }`}>
                      {accord.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-700 mt-1">{accord.description}</p>
                  <p className="text-xs text-gray-500 mt-1">Votes: {accord.votes.length}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
