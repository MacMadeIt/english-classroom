import { useOutletContext } from "react-router-dom";
import EditableHotspotLayer from "../../components/EditableHotspotLayer";
import { useLiveHotspots } from "../../hooks/useLiveHotspots";
import "./WhiteboardScene.css";

export default function WhiteboardScene() {
  const { openActivity, classroomId, editMode } = useOutletContext();
  const { hotspots } = useLiveHotspots(classroomId, "front");

  return (
    <div className="room-view">
      <div className="room-view__surface whiteboard-surface">
        <EditableHotspotLayer
          classroomId={classroomId}
          scene="front"
          hotspots={hotspots}
          editMode={editMode}
          lightTheme
          onOpenActivity={openActivity}
        />
      </div>
    </div>
  );
}
