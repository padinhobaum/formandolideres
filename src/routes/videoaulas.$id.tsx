import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import VideoLessonDetailPage from "@/pages/VideoLessonDetailPage";

export const Route = createFileRoute("/videoaulas/$id")({
  component: () => (
    <ProtectedRoute>
      <VideoLessonDetailPage />
    </ProtectedRoute>
  ),
});
