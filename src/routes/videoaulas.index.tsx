import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import VideoLessonsPage from "@/pages/VideoLessonsPage";

export const Route = createFileRoute("/videoaulas/")({
  component: () => (
    <ProtectedRoute>
      <VideoLessonsPage />
    </ProtectedRoute>
  ),
});
