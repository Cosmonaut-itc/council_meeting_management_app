import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { MeetingCard } from "./MeetingCard";

interface Meeting {
  _id: string;
  title: string;
  date: number;
  status: "scheduled" | "in_progress" | "completed";
  mediator: any;
  attendeeDetails: any[];
  memo?: string;
}

interface MeetingsListProps {
  meetings: Meeting[];
  currentUser: {
    _id: string;
    name: string;
    role: "mediator" | "council_member";
  };
}

export function MeetingsList({ meetings, currentUser }: MeetingsListProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newMeeting, setNewMeeting] = useState({
    title: "",
    date: "",
    memo: "",
  });

  const createMeeting = useMutation(api.meetings.createMeeting);

  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMeeting.title || !newMeeting.date) return;

    try {
      await createMeeting({
        title: newMeeting.title,
        date: new Date(newMeeting.date).getTime(),
        attendees: [], // For now, empty - can be enhanced later
        memo: newMeeting.memo || undefined,
      });
      
      setNewMeeting({ title: "", date: "", memo: "" });
      setShowCreateForm(false);
      toast.success("Meeting created successfully!");
    } catch (error) {
      toast.error("Failed to create meeting");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Council Meetings</h2>
        {currentUser.role === "mediator" && (
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            {showCreateForm ? "Cancel" : "New Meeting"}
          </button>
        )}
      </div>

      {showCreateForm && (
        <div className="bg-white p-6 rounded-lg border shadow-sm">
          <h3 className="text-lg font-semibold mb-4">Create New Meeting</h3>
          <form onSubmit={handleCreateMeeting} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Meeting Title
              </label>
              <input
                type="text"
                value={newMeeting.title}
                onChange={(e) => setNewMeeting({ ...newMeeting, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter meeting title"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date & Time
              </label>
              <input
                type="datetime-local"
                value={newMeeting.date}
                onChange={(e) => setNewMeeting({ ...newMeeting, date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Memo (Optional)
              </label>
              <textarea
                value={newMeeting.memo}
                onChange={(e) => setNewMeeting({ ...newMeeting, memo: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3}
                placeholder="Meeting notes or agenda"
              />
            </div>
            
            <div className="flex gap-2">
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
              >
                Create Meeting
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-4">
        {meetings.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <p>No meetings scheduled yet.</p>
            {currentUser.role === "mediator" && (
              <p className="mt-2">Create your first meeting to get started!</p>
            )}
          </div>
        ) : (
          meetings.map((meeting) => (
            <MeetingCard
              key={meeting._id}
              meeting={meeting}
              currentUser={currentUser}
            />
          ))
        )}
      </div>
    </div>
  );
}
